import { mock } from 'bun:test';

import type { BindingValue, StateAdapter, UiNode } from '@ankhorage/contracts';

import { resolveTemplate } from '../src/index';

await mock.module('react-native', () => ({
  StyleSheet: { create: <T>(styles: T) => styles },
  Text: () => null,
  View: () => null,
}));

const runtime = await import('@ankhorage/runtime');
export const manifest = resolveTemplate(
  'social_community',
  'social-media-manager',
).createAppManifest();
const PREFIX = 'social-media-manager';
export const channel = { connectionId: 'connection-1', targetId: 'target-1' };

/*** Build one persisted draft as the Projects host returns it. */
export function draft(content: Record<string, BindingValue>, revision = 3, id = 'draft-1') {
  return { id, revision, content };
}

/*** Let already started dispatches reach their next waiting point. */
export function tick(ms = 5): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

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

/*** Answer from authored responses, where null is an empty success, else write the draft. */
function createAnswers(answers: ReadonlyMap<string, BindingValue>, revisions: Map<string, number>) {
  /*** Persist one draft write, rejecting a stale expected revision. */
  const write = (operation: string, input: unknown): BindingValue | undefined => {
    const { body, draftId } = input as {
      body: Record<string, BindingValue>;
      draftId?: string;
    };
    if (operation === 'drafts.create') {
      const id = `draft-${String(revisions.size + 1)}`;
      revisions.set(id, 1);
      return draft(body, 1, id);
    }
    const id = draftId ?? '';
    const expected = body.expectedRevision;
    const current = revisions.get(id) ?? Number(expected);
    if (current !== expected) return undefined;
    revisions.set(id, current + 1);
    return draft(body.content as Record<string, BindingValue>, current + 1, id);
  };

  return (operation: string, input: unknown): BindingValue | undefined => {
    if (answers.has(operation)) return answers.get(operation);
    const isWrite = operation === 'drafts.create' || operation === 'drafts.update';
    return isWrite ? write(operation, input) : undefined;
  };
}

/***
 * Answer host calls like the revision-checking Projects draft store. Other operations answer from
 * the authored responses; operations without a response fail.
 */
function createRecorder(responses: Readonly<Record<string, BindingValue>>) {
  const calls: { input: unknown; operation: string }[] = [];
  const answers = new Map(Object.entries<BindingValue>({ 'content.list': [], ...responses }));
  const revisions = new Map<string, number>();
  const failing = new Set<string>();
  const refusals = new Map<string, string>();
  const held = new Map<string, Promise<void>>();

  const answer = createAnswers(answers, revisions);

  return {
    calls,
    failing,
    /*** Fail the next calls of one operation with the diagnostic code a host transport reports. */
    refuse: (operation: string, code: string) => {
      failing.add(operation);
      refusals.set(operation, code);
    },
    respond: (operation: string, value: BindingValue) => answers.set(operation, value),
    /*** Keep the next calls of one operation in flight until released. */
    hold: (operation: string): (() => void) => {
      const gate = Promise.withResolvers<undefined>();
      held.set(operation, gate.promise);
      return () => {
        held.delete(operation);
        gate.resolve(undefined);
      };
    },
    execute: async (args: { capability: string; input?: unknown }) => {
      const operation = args.capability.replace('api.social-manager.projects.social.', '');
      calls.push({ input: args.input, operation });
      await held.get(operation);
      const data = failing.has(operation) ? undefined : answer(operation, args.input);
      const code = refusals.get(operation);
      const diagnostics =
        code === undefined ? [] : [{ code, message: 'Refused.', severity: 'error' as const }];
      return data === undefined
        ? { diagnostics, ok: false as const }
        : { data, diagnostics: [], ok: true as const };
    },
  };
}

/*** Find the authored node that owns one event binding, including repeated choices. */
function eventNode(componentId: string): UiNode {
  const match = Object.values(manifest.screens)
    .map(({ root }) => findNode(root, componentId))
    .find((node) => node !== undefined);
  return match ?? { id: componentId, type: 'Button' };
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

/*** Compose real state capabilities with the recording host. */
function createExecutor(
  apiCapabilityExecutor: ReturnType<typeof createRecorder>['execute'],
  stateAdapter: StateAdapter,
) {
  return runtime.composeRuntimeCapabilityExecutor({ apiCapabilityExecutor, stateAdapter });
}

/*** Own the write sequences of one application and retain the latest reported event operation. */
function createRuntimeInstance() {
  const lifecycle = { capability: '', errorCode: '', errorMessage: '', status: 'idle' };
  const eventOperationLifecycle = runtime.createRuntimeEventOperationLifecycle((next) => {
    lifecycle.status = next.status;
    lifecycle.errorMessage = next.errorMessage;
    lifecycle.errorCode = next.errorCode ?? '';
    lifecycle.capability = next.capability ?? '';
  });
  const registry = runtime.createRuntimeActionRegistry();
  return { eventOperationLifecycle, lifecycle, registry };
}

/*** Dispatch authored events through one Runtime application instance with retained state. */
export function createHost(
  responses: Readonly<Record<string, BindingValue>> = {},
  initial: Readonly<Record<string, BindingValue>> = {},
) {
  const recorder = createRecorder(responses);
  const slots = new Map<string, BindingValue | undefined>();
  const stateAdapter: StateAdapter = runtime.createRuntimeMemoryStateAdapter({
    initialState: { [PREFIX]: initial },
  });
  const { eventOperationLifecycle, lifecycle, registry } = createRuntimeInstance();
  const executeCapability = createExecutor(recorder.execute, stateAdapter);
  const resultSlots = () => Object.fromEntries(slots);

  return {
    ...recorder,
    lifecycle,
    operations: () => recorder.calls.map(({ operation }) => operation),
    seed: (slot: string, value: BindingValue) => slots.set(slot, value),
    write: (path: string, value: BindingValue) => stateAdapter.set(`${PREFIX}.${path}`, value),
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
      context?: Readonly<Record<string, unknown>>,
    ) =>
      registry.dispatchComponentEvent({
        apis: manifest.infra.apis ?? {},
        ...(context === undefined ? {} : { context }),
        dataBindings: manifest.dataBindings ?? {},
        event: { payload, sourceNodeId: componentId, type: eventType },
        eventName,
        executeCapability,
        eventOperationLifecycle,
        node: eventNode(componentId),
        resultSlots: resultSlots(),
        stateAdapter,
        writeResultSlot: (slot, value) => slots.set(slot, value),
      }),
  };
}

export type ComposerHost = ReturnType<typeof createHost>;

/*** Type into the title or caption field. */
export function type(host: ComposerHost, componentId: string, value: string) {
  return host.dispatch(componentId, 'changeText', { value }, 'textInput.changeText');
}
