import { expect, mock, test } from 'bun:test';

import type { PropBinding, UiNode } from '@ankhorage/contracts';
import { isRecord } from '@ankhorage/utility/object';

import type {
  AnkhAuthoringDraftMutationRequest,
  AnkhAuthoringInputContext,
} from '../src/authoring';

await mock.module('react-native', () => ({
  StyleSheet: { create: <T>(styles: T) => styles },
}));
const { applyAnkhAuthoringDraftMutation, createAnkhAuthoringConfiguration } =
  await import('../src/authoring');

const node: UiNode = { id: 'save', type: 'Button', props: {} };
const literal = { kind: 'literal', value: 'a' } as const;
const catalogs: AnkhAuthoringInputContext['bindingCapabilities'] = {
  apis: {},
  capabilities: [
    {
      id: 'host.profile',
      owner: 'host',
      access: ['read'],
      binding: { kind: 'context', bindableAs: ['source'] },
    },
    {
      id: 'host.submit',
      owner: 'host',
      access: ['invoke'],
      binding: { kind: 'action', bindableAs: ['target'] },
    },
  ],
};
const stateSources = [{ label: 'Name', path: 'user.name' }];

function inputs(binding: PropBinding, host: Partial<AnkhAuthoringInputContext> = {}) {
  return {
    screenId: 'home',
    draft: {
      capability: 'host.draft.apply',
      propBindings: { disabled: binding },
      statePath: ['d'],
    },
    ...host,
  } satisfies AnkhAuthoringInputContext;
}

function compose(authoringInputs: AnkhAuthoringInputContext) {
  return createAnkhAuthoringConfiguration({
    authoringInputs,
    componentDataBindingRegistry: {},
    mutationCapabilities: { bindingPropUpsert: 'templates.manifest.binding.prop.upsert' },
    mutationContext: { input: {} },
    statePaths: { componentDataBindingRegistry: ['b'], theme: ['t'], uiNode: ['n'] },
    theme: {
      dark: { harmony: 'monochromatic', primaryColor: '#312E81' },
      id: 'default',
      light: { harmony: 'monochromatic', primaryColor: '#4F46E5' },
      name: 'Default',
    },
    uiNode: node,
  });
}

function set(authoringInputs: AnkhAuthoringInputContext, path: string[], value: unknown) {
  const request = {
    kind: 'set',
    path,
    value,
    draftPath: ['d', 'propBindings', 'disabled'],
    nodeId: 'save',
    screenId: 'home',
    propName: 'disabled',
  } as AnkhAuthoringDraftMutationRequest;
  return applyAnkhAuthoringDraftMutation({
    authoringInputs,
    componentDataBindingRegistry: {},
    request,
    uiNode: node,
  });
}

/*** Every Select option label of the composed controls. */
function labels(configuration: ReturnType<typeof compose>): string[] {
  const found: string[] = [];
  const visit = (value: unknown) => {
    if (Array.isArray(value)) value.forEach(visit);
    else if (isRecord(value)) {
      if (typeof value.label === 'string' && typeof value.value === 'string')
        found.push(value.label);
      Object.values(value).forEach(visit);
    }
  };
  visit(configuration);
  return found;
}

const available = (configuration: ReturnType<typeof compose>) =>
  configuration.authoringInputs.find(
    ({ name, operation }) => name === 'disabled' && operation === 'bindingPropUpsert',
  );

test('offers state and capability forms only for host-supplied sources', () => {
  const bare = compose(inputs({ value: literal }));
  const hosted = compose(
    inputs({ value: literal }, { bindingCapabilities: catalogs, stateSources }),
  );

  expect(available(bare)?.availability).toBe('available');
  expect(labels(bare)).toContain('Lookup');
  expect(labels(bare)).not.toContain('State');
  expect(labels(bare)).not.toContain('Capability');
  for (const label of ['State', 'Capability', 'Literal']) expect(labels(hosted)).toContain(label);
});

test('writes offered sources, keeps lifecycle fallbacks and rejects unknown sources', () => {
  const binding: PropBinding = { value: literal, loading: { state: 'loading', value: literal } };
  const hosted = inputs(binding, { bindingCapabilities: catalogs, stateSources });
  const state = { kind: 'state', path: { kind: 'literal', value: 'user.name' } };

  const written: unknown = set(hosted, ['value'], state);

  expect(written).toEqual({
    status: 'updated',
    value: { ...binding, value: state },
  });
  expect(set(hosted, ['value'], { capability: 'host.profile' }).status).toBe('updated');
  expect(set(hosted, ['value'], { capability: 'host.submit' }).status).toBe('rejected');
  expect(
    set(hosted, ['value'], { kind: 'state', path: { kind: 'literal', value: 'x' } }).status,
  ).toBe('rejected');
  expect(set(inputs(binding), ['value'], state).status).toBe('rejected');
});

test('keeps existing reads the host does not offer and edits around them', () => {
  const binding: PropBinding = {
    value: {
      kind: 'fallback',
      value: { kind: 'state', path: { kind: 'string', parts: [literal] } },
      fallback: { capability: 'other.source', path: 'x' },
    },
  };
  const hosted = inputs(binding);
  const composed = compose(hosted);

  expect(available(composed)?.availability).toBe('available');
  expect(set(hosted, ['value', 'fallback', 'path'], 'y').status).toBe('updated');
  expect(set(hosted, ['value', 'value', 'path', 'parts', '0', 'value'], 'z').status).toBe(
    'rejected',
  );
});

test('composes every offered form and nested collections', () => {
  for (const value of [
    { kind: 'string', parts: [] },
    { kind: 'lookup', source: literal, cases: [], fallback: literal },
    { kind: 'fallback', value: literal, fallback: literal },
    { kind: 'transform', value: literal, transforms: [] },
    { kind: 'filter', source: { kind: 'array', items: [] }, rules: [] },
    { kind: 'project', source: { kind: 'array', items: [] }, fields: {} },
    { kind: 'object', fields: {} },
    { kind: 'array', items: [literal] },
    { kind: 'literal', value: { a: [1, true, null] } },
  ] as const) {
    expect(available(compose(inputs({ value })))?.availability).toBe('available');
  }
});

test('adds entries to recursive collections with valid expressions', () => {
  const written = (value: PropBinding['value']) =>
    JSON.stringify(compose(inputs({ value })).dataBindings);

  expect(written({ kind: 'array', items: [] })).toContain('["value","items","0"]');
  expect(written({ kind: 'string', parts: [] })).toContain('["value","parts","0"]');
  expect(written({ kind: 'lookup', source: literal, cases: [], fallback: literal })).toContain(
    '["value","cases","0"]',
  );
});
