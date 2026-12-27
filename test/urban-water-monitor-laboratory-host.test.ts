import { expect, test } from 'bun:test';

import type { BindingValue, UiNode } from '@ankhorage/contracts';
import {
  composeRuntimeCapabilityExecutor,
  createRuntimeEventOperationBindingContext,
  createRuntimeEventOperationLifecycle,
  createRuntimeMemoryStateAdapter,
  dispatchRuntimeComponentEvent,
  IDLE_RUNTIME_EVENT_OPERATION_STATE,
  resolveRuntimeBindingExpressionSync,
  resolveRuntimeBindingValueSync,
  type RuntimeEventOperationState,
} from '@ankhorage/runtime';

import createLaboratoryFeature from '../src/templates/categories/business-productivity/urban-water-monitor/laboratory/createLaboratoryFeature.js';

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

/** Find one laboratory node by its stable manifest identity. */
function node(id: string): UiNode {
  const find = (candidate: UiNode): UiNode | undefined =>
    candidate.id === id ? candidate : candidate.children?.map(find).find(Boolean);
  const matched = Object.values(createLaboratoryFeature().screens)
    .map(({ root }) => find(root))
    .find(Boolean);
  if (matched === undefined) throw new Error(`Missing ${id} node.`);
  return matched;
}

/** Read the rejected row values published by the current import operation. */
function rejectedRows(operation: RuntimeEventOperationState): unknown {
  const { repeat } = node('lab-import-form-rejected-rows');
  if (repeat === undefined) throw new Error('Missing rejected rows repeat.');
  return resolveRuntimeBindingExpressionSync(repeat.source, {
    context: createRuntimeEventOperationBindingContext(undefined, operation),
  });
}

/** Render one primitive rejected row value through the published repeated-item binding. */
function rejectedRow(row: number): unknown {
  const { props = {} } =
    new Map(Object.entries(dataBindings)).get('lab-import-form-rejected-rows-row') ?? {};
  const binding = new Map(Object.entries(props)).get('text');
  if (binding === undefined) throw new Error('Missing rejected row text binding.');
  return resolveRuntimeBindingValueSync(binding, { context: { item: row } });
}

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

/** Fail one import operation with the declared Runtime-visible failure data. */
function failImportOperation(
  lifecycle: ReturnType<typeof createRuntimeEventOperationLifecycle>,
  errorCode?: string,
  failureDetail?: RuntimeEventOperationState['failureDetail'],
) {
  const invocation = lifecycle.start({
    capability: 'api.urban-water-monitor.projects.uwm.lab.import',
    nodeId: 'lab-import-form-send',
  });
  if (invocation === undefined) throw new Error('The import operation did not start.');
  lifecycle.fail(invocation, 'The operation could not be completed.', errorCode, failureDetail);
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
        context: createRuntimeEventOperationBindingContext(undefined, operation),
        resultSlots: Object.fromEntries(resultSlots),
        stateAdapter,
      });
    },
    operation: () => operation,
    fail: (errorCode?: string, failureDetail?: RuntimeEventOperationState['failureDetail']) =>
      failImportOperation(eventOperationLifecycle, errorCode, failureDetail),
  };
}

test('an import sends the picked file and reports only the confirmed row count', async () => {
  const session = createSession({
    'projects.uwm.lab.import': { data: { data: { imported: 3 } } },
  });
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

test('resolves rejected, partial and generic import outcomes from Runtime bindings', () => {
  const rejected = createSession({});
  rejected.fail('import_rejected', { rejectedRows: [4, 7] });
  expect(rejected.read('lab-import-form-status', 'text')).toBe(
    'Import rejected, nothing was stored. Check the rejected row numbers, column names, required values and referenced IDs.',
  );
  expect(rejectedRows(rejected.operation())).toEqual([4, 7]);
  expect(rejectedRow(4)).toBe('Rejected row: 4');
  expect(rejectedRow(7)).toBe('Rejected row: 7');
  rejected.fail();
  expect(rejectedRows(rejected.operation())).toBeUndefined();

  const partial = createSession({});
  partial.fail(undefined, { failedRow: 9, importedCount: 0 });
  expect(partial.read('lab-import-form-status', 'text')).toBe(
    'Import failed after partially storing 0 records. Failed row: 9.',
  );

  const generic = createSession({});
  generic.fail();
  expect(generic.read('lab-import-form-status', 'text')).toBe(
    'Import not confirmed. It may be incomplete and some rows may already be stored. Reload the results and compare them with the file before importing again.',
  );
});

test('a failed follow-up import replaces an earlier success in the resolved Runtime binding', async () => {
  const session = createSession({
    'projects.uwm.lab.import': { data: { data: { imported: 3 } } },
  });
  session.set('lab-import-form.draft.file', file);

  await session.emit('lab-import-form-send', 'press', 'Button');
  expect(session.read('lab-import-form-status', 'text')).toBe('Imported rows: 3');

  session.replies['projects.uwm.lab.import'] = {};
  await session.emit('lab-import-form-send', 'press', 'Button');
  expect(session.read('lab-import-form-status', 'text')).toBe(
    'Import not confirmed. It may be incomplete and some rows may already be stored. Reload the results and compare them with the file before importing again.',
  );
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
    'projects.uwm.files.download': {
      data: { fileName: 'results.csv', url: 'https://files.example/signed' },
    },
  });
  await session.emit('lab-files-uri', 'valueChange', 'Select', { value: stored.uri });
  await session.emit('lab-files-request', 'press', 'Button');

  expect(session.calls).toEqual([
    { operation: 'projects.uwm.files.download', input: { uri: stored.uri } },
  ]);
  expect(session.read('lab-files-link', 'href')).toBe('https://files.example/signed');

  session.replies['projects.uwm.files.download'] = {};
  await session.emit('lab-files-request', 'press', 'Button');
  expect(session.read('lab-files-status', 'text')).toStartWith('No link was issued.');
});
