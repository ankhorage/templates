import { expect, test } from 'bun:test';

import type { EventBinding, UiNode } from '@ankhorage/contracts';
import { resolveBindingInputMapSync } from '@ankhorage/runtime/bindings';
import { CAPABILITIES } from '@ankhorage/runtime/capabilities';
import { isRecord } from '@ankhorage/utility/object';

import type { AnkhAuthoringDraftMutationRequest } from '../src/authoring';
import {
  appendBindingEvent,
  applyAnkhAuthoringDraftMutation,
  createAnkhAuthoringConfiguration,
} from '../src/authoring';

import { isBindingInvocationEvent } from './fixtures/isBindingInvocation.js';

const NODE: UiNode = { id: 'cta', props: {}, type: 'Button' };
const DRAFT_PATH = ['authoring', 'draft', 'eventBindings', 'press'];
const CATALOG = [
  ...CAPABILITIES,
  {
    access: ['invoke'],
    binding: { bindableAs: ['target'], kind: 'action' },
    id: 'host.books',
    owner: '@ankhorage/host',
  },
] as const;

/*** Supply one event draft over the published Runtime catalog and one host search provider. */
function inputsFor(draft: EventBinding) {
  return {
    bindingCapabilities: { apis: {}, capabilities: CATALOG },
    draft: {
      capability: 'host.draft.apply',
      eventBindings: { press: draft },
      statePath: ['authoring', 'draft'],
    },
    screenId: 'home',
  } satisfies Parameters<typeof applyAnkhAuthoringDraftMutation>[0]['authoringInputs'];
}

/*** Compose the canonical projection for one draft. */
function project(draft: EventBinding) {
  return createAnkhAuthoringConfiguration({
    authoringInputs: inputsFor(draft),
    componentDataBindingRegistry: {},
    mutationCapabilities: { bindingEventAppend: 'templates.manifest.binding.event.append' },
    mutationContext: { input: { projectId: { kind: 'literal', value: 'project-1' } } },
    statePaths: {
      componentDataBindingRegistry: ['authoring', 'bindings'],
      theme: ['authoring', 'theme'],
      uiNode: ['authoring', 'node'],
    },
    theme: {
      dark: { harmony: 'monochromatic', primaryColor: '#312E81' },
      id: 'default',
      light: { harmony: 'monochromatic', primaryColor: '#4F46E5' },
      name: 'Default',
    },
    uiNode: NODE,
  });
}

/*** Find the composed control that carries one Runtime binding. */
function findControl(value: unknown, id: string): UiNode | undefined {
  if (isRecord(value) && value.id === id && typeof value.type === 'string') {
    return value as unknown as UiNode;
  }
  const children = Array.isArray(value) ? value : isRecord(value) ? Object.values(value) : [];
  return children.map((child) => findControl(child, id)).find((node) => node !== undefined);
}

/*** List what one control can emit: a Select option, typed text or a plain press. */
function payloads(control: UiNode, eventName: string, text: string) {
  if (eventName === 'press') return [{}];
  if (eventName === 'changeText') return [{ value: text }];
  const options: unknown = control.props?.options;
  return Array.isArray(options)
    ? options.filter(isRecord).map(({ value }) => ({ value: value as string }))
    : [];
}

/*** Resolve every draft mutation the projected controls can dispatch. */
function emitted(draft: EventBinding, text = '') {
  const authored = project(draft);
  return Object.values(authored.dataBindings)
    .flatMap(({ componentId, events }) =>
      Object.entries(events ?? {}).flatMap(([eventName, bindings]) =>
        bindings
          .filter(isBindingInvocationEvent)
          .filter(({ target }) => target.capability === 'host.draft.apply')
          .flatMap(({ target }) => {
            const control = findControl(authored, componentId);
            if (!control) throw new Error(`No control was composed for ${componentId}.`);
            const source = `${control.type.charAt(0).toLowerCase()}${control.type.slice(1)}`;
            return payloads(control, eventName, text).map((payload) =>
              resolveBindingInputMapSync(target.input, {
                capabilityValues: { [`${source}.${eventName}`]: { payload } },
              }),
            );
          }),
      ),
    )
    .filter(isRequest);
}

/*** Narrow a resolved event input to the public draft request shape. */
function isRequest(value: unknown): value is AnkhAuthoringDraftMutationRequest {
  return isRecord(value) && Array.isArray(value.path);
}

const apply = (draft: EventBinding, request: AnkhAuthoringDraftMutationRequest) =>
  applyAnkhAuthoringDraftMutation({
    authoringInputs: inputsFor(draft),
    componentDataBindingRegistry: {},
    request,
    uiNode: NODE,
  });

const set = (
  path: readonly string[],
  value: Extract<AnkhAuthoringDraftMutationRequest, { kind: 'set' }>['value'],
): AnkhAuthoringDraftMutationRequest => ({
  draftPath: DRAFT_PATH,
  eventName: 'press',
  kind: 'set',
  nodeId: 'cta',
  path,
  screenId: 'home',
  value,
});

/*** Apply one mutation and require the host draft to change. */
function updated(draft: EventBinding, request: AnkhAuthoringDraftMutationRequest): EventBinding {
  const result = apply(draft, request);
  if (result.status !== 'updated') throw new Error(result.reason);
  return result.value as unknown as EventBinding;
}

/*** Apply the first mutation a projected control emits for one path and predicate. */
function operate(
  draft: EventBinding,
  path: string,
  matches: (value: unknown) => boolean = () => true,
  text = '',
): EventBinding {
  const request = emitted(draft, text).find(
    (candidate) =>
      candidate.path.join('.') === path && candidate.kind === 'set' && matches(candidate.value),
  );
  if (!request) throw new Error(`No control writes ${path}.`);
  return updated(draft, request);
}

const NORMAL: EventBinding = { target: { capability: 'runtime.actions' } };

const isSearch = (value: unknown) => isRecord(value) && Array.isArray(value.rules);

test('creates and edits a federated search from an ordinary event draft', () => {
  const created = operate(NORMAL, 'target', isSearch);
  expect(created).toEqual({
    target: {
      identity: { field: '' },
      query: { kind: 'literal', value: '' },
      result: '',
      rules: [],
    },
  });

  const named = operate(created, 'target.result', undefined, 'books');
  const identified = operate(named, 'target.identity.field', undefined, 'isbn');
  const reading = operate(
    identified,
    'target.query',
    (value) => isRecord(value) && 'capability' in value,
  );
  const queried = operate(
    reading,
    'target.query.capability',
    (value) => value === 'runtime.search.query',
  );
  const ruled = operate(queried, 'target.rules.0');
  const provided = operate(ruled, 'target.rules.0.providers.0');

  expect(provided.target).toMatchObject({
    identity: { field: 'isbn' },
    query: { capability: 'runtime.search.query' },
    result: 'books',
    rules: [{ providers: [{ fields: {}, id: '' }] }],
  });
  const registry = appendBindingEvent({}, NODE, 'press', provided);
  expect(JSON.parse(JSON.stringify(registry))).toMatchObject({
    cta: { events: { press: [provided] } },
  });
});

test('creates and edits a search continuation and returns to an invocation', () => {
  const created = operate(
    NORMAL,
    'target',
    (value) => isRecord(value) && 'continueSearch' in value,
  );
  const edited = operate(created, 'target.continueSearch', undefined, 'books');
  expect(edited).toEqual({ target: { continueSearch: 'books' } });

  const invoked = operate(edited, 'target', (value) => isRecord(value) && 'capability' in value);
  expect(invoked.target).toHaveProperty('capability');
});

test('never offers a read-only source as an event target', () => {
  const targets = emitted(NORMAL)
    .filter(({ path, kind }) => kind === 'set' && path.join('.') === 'target.capability')
    .map((request) => (request.kind === 'set' ? request.value : undefined));
  expect(targets).toContain('runtime.search');
  expect(targets).toContain('host.books');
  expect(targets).not.toContain('runtime.search.query');
  expect(targets).not.toContain('runtime.repeat.item');
  expect(apply(NORMAL, set(['target', 'capability'], 'runtime.search.query')).status).toBe(
    'rejected',
  );

  const search: EventBinding = {
    target: {
      identity: { field: 'id' },
      query: { kind: 'literal', value: '' },
      result: 'books',
      rules: [{ id: 'all', providers: [{ capability: 'host.books', fields: {}, id: 'books' }] }],
    },
  };
  const provider = ['target', 'rules', '0', 'providers', '0', 'capability'];
  const offered = emitted(search)
    .filter(({ path }) => path.join('.') === provider.join('.'))
    .map((request) => (request.kind === 'set' ? request.value : undefined));
  expect(offered).toContain('runtime.search');
  expect(offered).not.toContain('runtime.search.query');
  expect(apply(search, set(provider, 'runtime.search.query')).status).toBe('rejected');
});

test('offers only source capabilities to read inside a search', () => {
  const search: EventBinding = {
    target: {
      identity: { field: 'id' },
      query: { capability: 'runtime.search.query' },
      result: 'books',
      rules: [],
    },
  };
  const read = (capability: string) =>
    apply(search, set(['target', 'query'], { capability })).status;

  expect(read('runtime.search')).toBe('updated');
  expect(read('host.books')).toBe('rejected');
});

test('adds the declared schedule of a federated search', () => {
  const created = operate(NORMAL, 'target', isSearch);
  const scheduled = operate(created, 'target.schedule');

  expect(scheduled.target).toHaveProperty('schedule.kind', 'debounce');
});
