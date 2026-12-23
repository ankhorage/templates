import { expect, mock, test } from 'bun:test';

import type { BindingValue, StateAdapter, UiNode } from '@ankhorage/contracts';

import { resolveTemplate } from '../src/index';

await mock.module('react-native', () => ({
  StyleSheet: { create: <T>(styles: T) => styles },
  Text: () => null,
  View: () => null,
}));

const runtime = await import('@ankhorage/runtime');
const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
const PREFIX = 'social-media-manager';
const dataBindings = manifest.dataBindings ?? {};

/*** Find one authored node by its stable manifest identity. */
function findNode(node: UiNode, id: string): UiNode | undefined {
  if (node.id === id) return node;
  const slotted = Object.values(node.slots ?? {}).flat();
  for (const child of [...(node.children ?? []), ...slotted]) {
    const match = findNode(child, id);
    if (match !== undefined) return match;
  }
  return undefined;
}

/*** Record host calls and answer them; operations without a response fail. */
function createRecorder(responses: Readonly<Record<string, BindingValue>>) {
  const calls: { input: unknown; operation: string }[] = [];
  const answers = new Map(Object.entries(responses));
  return {
    calls,
    execute: (args: { capability: string; input?: unknown }) => {
      const operation = args.capability.replace('api.social-manager.projects.social.', '');
      calls.push({ input: args.input, operation });
      const data = answers.get(operation);
      return Promise.resolve(
        data === undefined
          ? { diagnostics: [], ok: false as const }
          : { data, diagnostics: [], ok: true as const },
      );
    },
  };
}

/*** Find the authored node that owns one event binding, including repeated choices. */
function eventNode(componentId: string): UiNode {
  const match = Object.values(manifest.screens)
    .map(({ root }) => findNode(root, componentId))
    .find((node) => node !== undefined);
  return match ?? { id: componentId, type: 'Chip' };
}

/*** Read one authored prop binding against the current host state. */
function readProp(
  componentId: string,
  prop: string,
  context: Parameters<typeof runtime.resolveRuntimeBindingExpressionSync>[1],
): unknown {
  const binding = new Map(Object.entries(manifest.dataBindings ?? {})).get(componentId);
  const expression = new Map(Object.entries(binding?.props ?? {})).get(prop)?.value;
  if (expression === undefined) throw new Error(`Missing ${componentId}.${prop} binding.`);
  return runtime.resolveRuntimeBindingExpressionSync(expression, context);
}

const dispatchEvent = runtime.dispatchRuntimeComponentEvent;

/*** Compose real state capabilities with the recording host. */
function createExecutor(
  apiCapabilityExecutor: ReturnType<typeof createRecorder>['execute'],
  stateAdapter: StateAdapter,
) {
  return runtime.composeRuntimeCapabilityExecutor({ apiCapabilityExecutor, stateAdapter });
}

/*** Dispatch authored events through Runtime with retained state and result slots. */
function createHost(
  responses: Readonly<Record<string, BindingValue>> = {},
  initial: Readonly<Record<string, BindingValue>> = {},
) {
  const recorder = createRecorder(responses);
  const slots = new Map<string, BindingValue | undefined>();
  const stateAdapter: StateAdapter = runtime.createRuntimeMemoryStateAdapter({
    initialState: { [PREFIX]: initial },
  });
  const lifecycle = { errorMessage: '', status: 'idle' };
  const resultSlots = () => Object.fromEntries(slots);
  const executeCapability = createExecutor(recorder.execute, stateAdapter);

  return {
    calls: recorder.calls,
    lifecycle,
    operations: () => recorder.calls.map(({ operation }) => operation),
    seed: (slot: string, value: BindingValue) => slots.set(slot, value),
    read(path: string): unknown {
      const result = stateAdapter.get(`${PREFIX}.${path}`);
      return result.ok ? result.data : undefined;
    },
    prop: (componentId: string, prop: string) =>
      readProp(componentId, prop, {
        context: { runtime: { eventOperation: lifecycle } },
        resultSlots: resultSlots(),
        stateAdapter,
      }),
    dispatch: (
      componentId: string,
      eventName = 'press',
      payload = {},
      eventType = 'button.press',
    ) =>
      dispatchEvent({
        dataBindings,
        event: { payload, sourceNodeId: componentId, type: eventType },
        eventName,
        executeCapability,
        eventOperationLifecycle: runtime.createRuntimeEventOperationLifecycle((next) => {
          lifecycle.status = next.status;
          lifecycle.errorMessage = next.errorMessage;
        }),
        node: eventNode(componentId),
        resultSlots: resultSlots(),
        stateAdapter,
        writeResultSlot: (slot, value) => slots.set(slot, value),
      }),
  };
}

const draft = (content: Record<string, BindingValue>, revision = 3) => ({
  id: 'draft-1',
  revision,
  content,
});
const channel = { connectionId: 'connection-1', targetId: 'target-1' };

test('Using an asset keeps the unsaved title, caption, and destination of a new post', async () => {
  const host = createHost(
    {},
    {
      draft: { title: 'Launch', text: 'Caption', ...channel },
      library: { previewUrl: 'https://media.example.test/9', selectedMediaId: 'media-9' },
    },
  );

  await host.dispatch('library-use-in-post');

  expect(host.read('draft')).toEqual({
    title: 'Launch',
    text: 'Caption',
    mediaId: 'media-9',
    ...channel,
  });
  expect(host.read('content.selected-media')).toBe('https://media.example.test/9');
});

test('A draft without media or destination is saved with empty arrays', async () => {
  const host = createHost(
    { 'drafts.create': draft({}, 1), 'content.list': [] },
    { draft: { text: '', title: 'Idea' } },
  );

  await host.dispatch('composer-save-draft');

  expect(host.calls[0]).toEqual({
    operation: 'drafts.create',
    input: { destinations: [], mediaIds: [], text: '', title: 'Idea' },
  });
  expect(host.operations()).toEqual(['drafts.create', 'content.list']);
  expect(host.prop('composer-draft-status', 'children')).toBe('Draft');
});

test('Opening a saved draft restores its destination and drops values of the previous one', async () => {
  const host = createHost(
    {
      'drafts.read': draft({
        mediaIds: [],
        text: 'Body',
        title: 'Saved',
        destinations: [{ ...channel, text: 'Body', mediaIds: [] }],
      }),
      'connections.destinations.list': [
        { granted: true, target: { ...channel, accountId: '@brand' } },
      ],
    },
    {
      draft: { mediaId: 'stale-media' },
      content: { 'selected-media': 'https://media.example.test/stale' },
      schedule: { date: '2026-12-30', time: '10:00' },
    },
  );
  host.seed('social-manager.projects.social.content.list', [
    { id: 'draft:draft-1', kind: 'draft', draftId: 'draft-1' },
  ]);

  await host.dispatch(
    'content-draft-table',
    'rowActivate',
    { rowId: 'draft:draft-1' },
    'dataTable.rowActivate',
  );

  expect(host.read('draft')).toMatchObject({
    id: 'draft-1',
    revision: 3,
    title: 'Saved',
    text: 'Body',
    ...channel,
  });
  expect(host.read('draft.mediaId')).toBeUndefined();
  expect(host.read('content.selected-media')).toBeUndefined();
  expect(host.read('schedule.date')).toBeUndefined();
  expect(host.operations()).toEqual(['drafts.read', 'connections.destinations.list']);
  expect(host.prop('composer-draft-status', 'children')).toBe('Draft');
  expect(host.lifecycle.status).toBe('success');
});

test('Publication requires the unchanged saved revision and reports approval instead of success', async () => {
  const host = createHost(
    {
      'drafts.create': draft({}, 1),
      'content.list': [],
      'publications.publish': { approvalId: 'a', run: { id: 'r', status: 'waiting_for_approval' } },
      'publications.calendar.list': [],
      'publications.scheduled.list': [],
      'publications.history.list': [],
      'publications.receipts.list': [],
    },
    { draft: { title: 'Launch', text: 'Caption', ...channel }, publish: { mode: 'now' } },
  );

  expect(host.prop('composer-publish-now', 'disabled')).toBe(true);
  await host.dispatch('composer-publish-now');
  expect(host.operations()).toEqual([]);

  await host.dispatch('composer-save-draft');
  expect(host.prop('composer-publish-now', 'disabled')).toBe(false);
  host.calls.length = 0;
  await host.dispatch('composer-publish-now');

  expect(host.operations()).toEqual([
    'publications.publish',
    'publications.calendar.list',
    'publications.scheduled.list',
    'publications.history.list',
    'publications.receipts.list',
    'content.list',
  ]);
  expect(host.prop('composer-publication-status', 'text')).toBe(
    'Waiting for approval. Not published yet.',
  );

  await host.dispatch(
    'composer-title-input',
    'changeText',
    { value: 'Edited' },
    'textInput.changeText',
  );
  expect(host.prop('composer-publish-now', 'disabled')).toBe(true);
  expect(host.prop('composer-publication-status', 'text')).toBe('');
});

test('A failed save stays visible and cannot schedule the previous revision', async () => {
  const host = createHost(
    {},
    {
      content: { editorMode: 'draft' },
      draft: { id: 'draft-1', revision: 2, title: 'Changed', ...channel, savedSignature: 'old' },
      schedule: { date: '2026-12-30', time: '10:00' },
    },
  );

  await host.dispatch('composer-save-draft');

  expect(host.operations()).toEqual(['drafts.update']);
  expect(host.lifecycle.status).toBe('error');
  expect(host.prop('composer-publication-status', 'text')).toBe(host.lifecycle.errorMessage);
  expect(host.prop('schedule-confirm', 'disabled')).toBe(true);
  await host.dispatch('schedule-confirm');
  expect(host.operations()).toEqual(['drafts.update']);
});

test('A failed upload keeps the current image and stops follow-up requests', async () => {
  const host = createHost({}, { draft: { mediaId: 'media-1' } });

  await host.dispatch(
    'composer-media-uploader',
    'uploadRequest',
    { asset: { kind: 'local' } },
    'uploader.uploadRequest',
  );

  expect(host.operations()).toEqual(['media.upload']);
  expect(host.read('draft.mediaId')).toBe('media-1');
  expect(host.lifecycle.status).toBe('error');
});

test('Schedule controls appear only for scheduling and ask for the missing time', () => {
  const later = createHost({}, { draft: channel });
  const now = createHost({}, { publish: { mode: 'now' } });

  expect(later.prop('composer-schedule-field', 'when')).toBe(true);
  expect(now.prop('composer-schedule-field', 'when')).toBe(false);
  expect(now.prop('composer-publish-now-action', 'when')).toBe(true);
  expect(now.prop('composer-schedule-action', 'when')).toBe(false);
});
