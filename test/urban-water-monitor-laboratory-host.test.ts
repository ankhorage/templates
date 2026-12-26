import { expect, test } from 'bun:test';

import type { BindingValue, UiNode } from '@ankhorage/contracts';
import {
  composeRuntimeCapabilityExecutor,
  createRuntimeEventOperationLifecycle,
  createRuntimeMemoryStateAdapter,
  dispatchRuntimeComponentEvent,
  IDLE_RUNTIME_EVENT_OPERATION_STATE,
  resolveRuntimeBindingValueSync,
  type RuntimeEventOperationState,
} from '@ankhorage/runtime';

import createUrbanWaterMonitorDatabase from '../src/templates/categories/business-productivity/urban-water-monitor/createUrbanWaterMonitorDatabase.js';
import createLaboratoryApi from '../src/templates/categories/business-productivity/urban-water-monitor/laboratory/createLaboratoryApi.js';
import createLaboratoryFeature from '../src/templates/categories/business-productivity/urban-water-monitor/laboratory/createLaboratoryFeature.js';

const api = createLaboratoryApi(createUrbanWaterMonitorDatabase().api);
const { dataBindings } = createLaboratoryFeature();

type Reply = { readonly code?: string } | { readonly data: BindingValue };
interface Call {
  readonly input: unknown;
  readonly operation: string;
}

const file = {
  contentType: 'text/csv',
  fileName: 'results.csv',
  kind: 'local',
  uri: 'blob:app/results',
};
const stored = { checksum: 'sha256:abc', media_type: 'text/csv', uri: 'uwm-file://scope/abc.csv' };

/** Answer capability calls with the scripted replies and record them. */
function createHost(replies: Record<string, Reply>, calls: Call[]) {
  return ({ capability, input }: { capability: string; input?: unknown }) => {
    const name = capability.replace('api.urban-water-monitor.', '');
    calls.push({ operation: name, input });
    const reply = new Map(Object.entries(replies)).get(name) ?? { data: { data: [] } };
    return Promise.resolve(
      'data' in reply
        ? { data: reply.data, diagnostics: [], ok: true as const }
        : {
            diagnostics: [
              { code: reply.code ?? 'adapter-error', message: '', severity: 'error' as const },
            ],
            ok: false as const,
          },
    );
  };
}

/** Run laboratory events against a scripted host and read the bound values of its nodes. */
function createSession(replies: Record<string, Reply>) {
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const calls: Call[] = [];
  const resultSlots = new Map<string, BindingValue | undefined>();
  let operation: RuntimeEventOperationState = IDLE_RUNTIME_EVENT_OPERATION_STATE;
  const eventOperationLifecycle = createRuntimeEventOperationLifecycle((state) => {
    operation = state;
  });
  const executeCapability = composeRuntimeCapabilityExecutor({
    apiCapabilityExecutor: createHost(replies, calls),
    stateAdapter,
  });

  return {
    calls,
    replies,
    set: (path: string, value: BindingValue) => stateAdapter.set(`uwmLab.${path}`, value),
    async emit(node: string, eventName: string, type: UiNode['type'], payload: object = {}) {
      await dispatchRuntimeComponentEvent({
        apis: { [api.id]: api },
        dataBindings,
        event: { payload, sourceNodeId: node, type: `${type.toLowerCase()}.${eventName}` },
        eventName,
        eventOperationLifecycle,
        executeCapability,
        node: { id: node, type },
        resultSlots: Object.fromEntries(resultSlots),
        stateAdapter,
        writeResultSlot: (slot, value) => {
          resultSlots.set(slot, value);
        },
      });
    },
    read(node: string, prop: string): unknown {
      const props = new Map(Object.entries(dataBindings)).get(node)?.props ?? {};
      const binding = new Map(Object.entries(props)).get(prop);
      if (binding === undefined) throw new Error(`Missing ${node}.${prop} binding.`);
      return resolveRuntimeBindingValueSync(binding, {
        context: { runtime: { eventOperation: operation } },
        resultSlots: Object.fromEntries(resultSlots),
        stateAdapter,
      });
    },
  };
}

test('the client declares the documented host routes and their rejection codes', () => {
  expect(api.endpoints.uwm_host?.path).toBe('/host');
  expect(api.endpoints.uwm_host?.operations).toMatchObject({
    'projects.uwm.files.upload': { method: 'POST', path: '/files' },
    'projects.uwm.files.download': { method: 'GET', path: '/files' },
    'projects.uwm.lab.import': {
      method: 'POST',
      path: '/lab-imports',
      validationError: { codes: ['import_rejected', 'invalid_file'] },
    },
  });
});

test('an import sends the picked file and reports only the confirmed row count', async () => {
  const session = createSession({ 'projects.uwm.lab.import': { data: { data: { imported: 3 } } } });
  expect(session.read('lab-import-form-send', 'disabled')).toBe(true);

  await session.emit('lab-import-form-file', 'valueChange', 'Uploader', { value: file });
  expect(session.read('lab-import-form-send', 'disabled')).toBe(false);
  await session.emit('lab-import-form-send', 'press', 'Button');

  expect(session.calls).toEqual([
    { operation: 'projects.uwm.lab.import', input: { body: file } },
    { operation: 'lab_result.list', input: undefined },
  ]);
  expect(session.read('lab-import-form-status', 'text')).toBe('Imported rows: 3');
});

test('a rejected import differs from one that may be incomplete', async () => {
  const session = createSession({ 'projects.uwm.lab.import': { code: 'import_rejected' } });
  session.set('lab-import-form.draft.file', file);

  await session.emit('lab-import-form-send', 'press', 'Button');
  expect(session.read('lab-import-form-status', 'text')).toStartWith(
    'Import rejected, nothing was stored.',
  );

  session.replies['projects.uwm.lab.import'] = { code: 'invalid_file' };
  await session.emit('lab-import-form-send', 'press', 'Button');
  expect(session.read('lab-import-form-status', 'text')).toStartWith('File not accepted');

  // `import_incomplete` is an HTTP 500, for which no code reaches the app.
  session.replies['projects.uwm.lab.import'] = {};
  await session.emit('lab-import-form-send', 'press', 'Button');
  expect(session.read('lab-import-form-status', 'text')).toContain('may be incomplete');
  expect(session.calls.map(({ operation }) => operation)).not.toContain('lab_result.list');
});

test('an upload records the returned private reference without server-owned fields', async () => {
  const session = createSession({
    'projects.uwm.files.upload': { data: { data: stored } },
    'media.create': { data: { data: { id: 'media' } } },
  });
  session.set('lab-attachment-form.draft.file', file);
  session.set('lab-attachment-form.draft.subject_id', 'result');
  session.set('lab-attachment-form.draft.captured_at', '2026-12-01');

  await session.emit('lab-attachment-form-send', 'press', 'Button');

  expect(session.calls.slice(0, 2)).toEqual([
    { operation: 'projects.uwm.files.upload', input: { body: file } },
    {
      operation: 'media.create',
      input: {
        body: {
          subject_collection: 'uwm_lab_results',
          subject_id: 'result',
          captured_at: '2026-12-01',
          ...stored,
        },
      },
    },
  ]);
  expect(session.calls[2]).toEqual({
    operation: 'media.list',
    input: { 'filter[subject_collection]': 'uwm_lab_results' },
  });
  expect(session.read('lab-attachment-form-status', 'text')).toBe('File stored and linked.');
});

test('a failed upload or link is never reported as linked', async () => {
  const session = createSession({
    'projects.uwm.files.upload': { data: { data: stored } },
    'media.create': { data: { data: { id: 'media' } } },
  });
  const fill = () => {
    session.set('lab-attachment-form.draft.file', file);
    session.set('lab-attachment-form.draft.subject_id', 'result');
    session.set('lab-attachment-form.draft.captured_at', '2026-12-01');
  };
  fill();
  await session.emit('lab-attachment-form-send', 'press', 'Button');

  // The earlier success stays in its result slot and must not count for this attempt.
  session.replies['projects.uwm.files.upload'] = {};
  fill();
  const before = session.calls.length;
  await session.emit('lab-attachment-form-send', 'press', 'Button');
  expect(session.calls.slice(before)).toHaveLength(1);
  expect(session.read('lab-attachment-form-status', 'text')).toStartWith('Upload failed.');
  expect(session.read('lab-attachment-form-send', 'disabled')).toBe(false);

  session.replies['projects.uwm.files.upload'] = { data: { data: stored } };
  session.replies['media.create'] = {};
  await session.emit('lab-attachment-form-send', 'press', 'Button');
  expect(session.read('lab-attachment-form-status', 'text')).toStartWith(
    'The file was stored but not linked',
  );
});

test('a download links only the signed address of the current selection', async () => {
  const session = createSession({
    'projects.uwm.files.download': { data: { data: { url: 'https://files.example/signed' } } },
  });
  expect(session.read('lab-files-link', 'disabled')).toBe(true);
  await session.emit('lab-files-uri', 'valueChange', 'Select', { value: stored.uri });
  await session.emit('lab-files-request', 'press', 'Button');

  expect(session.calls).toEqual([
    { operation: 'projects.uwm.files.download', input: { uri: stored.uri } },
  ]);
  expect(session.read('lab-files-link', 'href')).toBe('https://files.example/signed');
  expect(session.read('lab-files-link', 'disabled')).toBe(false);

  await session.emit('lab-files-uri', 'valueChange', 'Select', { value: 'uwm-file://scope/def' });
  expect(session.read('lab-files-link', 'href')).toBe('');

  session.replies['projects.uwm.files.download'] = {};
  await session.emit('lab-files-request', 'press', 'Button');
  expect(session.read('lab-files-link', 'disabled')).toBe(true);
  expect(session.read('lab-files-status', 'text')).toStartWith('No link was issued.');
});
