import { expect, test } from 'bun:test';

import type { BindingExpression, UiNode } from '@ankhorage/contracts';
import { resolveBindingInputMapSync } from '@ankhorage/runtime/bindings';
import { isRecord } from '@ankhorage/utility/object';

import type { AnkhAuthoringDraftMutationRequest } from '../src/authoring';
import {
  applyAnkhAuthoringDraftMutation,
  createAnkhAuthoringConfiguration,
} from '../src/authoring';

import { isBindingInvocationEvent } from './fixtures/isBindingInvocation.js';

const NODE: UiNode = { id: 'cta', props: {}, type: 'Button' };
const DRAFT_PATH = ['authoring', 'draft', 'eventBindings', 'press'];
const KEPT = {
  kind: 'state',
  path: { kind: 'literal', value: ['next'] },
} satisfies BindingExpression;

/*** Offer one capability with scalar and object fields, and one without any declared input. */
function inputsFor(
  input?: Record<string, BindingExpression>,
  capability: `${string}.${string}` = 'host.save',
) {
  const base = {
    access: ['invoke'],
    binding: { bindableAs: ['target'], kind: 'action' },
    owner: '@ankhorage/host',
  } as const;
  return {
    bindingCapabilities: {
      apis: {},
      capabilities: [
        {
          ...base,
          id: 'host.save',
          input: {
            schema: {
              type: 'object',
              required: ['title'],
              properties: {
                title: { title: 'Title', type: 'string' },
                count: { type: 'integer' },
                draft: { type: 'boolean' },
                meta: { type: 'object' },
              },
            },
          },
        },
        { ...base, id: 'host.ping' },
      ],
    },
    draft: {
      capability: 'host.draft.apply',
      eventBindings: { press: { target: { capability, ...(input ? { input } : {}) } } },
      statePath: ['authoring', 'draft'],
    },
    screenId: 'home',
  } satisfies Parameters<typeof applyAnkhAuthoringDraftMutation>[0]['authoringInputs'];
}

/*** Compose the canonical projection for one supplied draft. */
function project(authoringInputs: ReturnType<typeof inputsFor>) {
  return createAnkhAuthoringConfiguration({
    authoringInputs,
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

/*** Resolve the draft mutations the projected controls can dispatch, typing `text` into inputs. */
function emitted(authoringInputs: ReturnType<typeof inputsFor>, text = '') {
  return Object.values(project(authoringInputs).dataBindings)
    .flatMap(({ events }) => Object.entries(events ?? {}))
    .flatMap(([eventName, bindings]) =>
      bindings
        .filter(isBindingInvocationEvent)
        .filter(({ target }) => target.capability === 'host.draft.apply')
        .map(({ target }) =>
          resolveBindingInputMapSync(target.input, {
            capabilityValues:
              eventName === 'changeText'
                ? { 'textInput.changeText': { payload: { value: text } } }
                : {},
          }),
        ),
    )
    .filter(isRequest)
    .filter(({ path }) => path.join('.').startsWith('target.input'));
}

/*** Narrow a resolved event input to the public draft request shape. */
function isRequest(value: unknown): value is AnkhAuthoringDraftMutationRequest {
  return isRecord(value) && Array.isArray(value.draftPath) && Array.isArray(value.path);
}

const apply = (
  authoringInputs: ReturnType<typeof inputsFor>,
  request: AnkhAuthoringDraftMutationRequest,
) =>
  applyAnkhAuthoringDraftMutation({
    authoringInputs,
    componentDataBindingRegistry: {},
    request,
    uiNode: NODE,
  });

const set = (path: readonly string[], value: string): AnkhAuthoringDraftMutationRequest => ({
  draftPath: DRAFT_PATH,
  eventName: 'press',
  kind: 'set',
  nodeId: 'cta',
  path,
  screenId: 'home',
  value,
});

test('offers the declared scalar fields and names the unavailable one', () => {
  const inputs = inputsFor({});
  const rendered = JSON.stringify(project(inputs));

  expect(rendered).toContain('Title (required)');
  expect(rendered).toContain('meta: No typed editor is available for object values.');
  const results = emitted(inputs).map((request) => apply(inputs, request));
  for (const [name, value] of [
    ['title', ''],
    ['count', 0],
    ['draft', false],
  ] as const) {
    expect(results).toContainEqual({
      status: 'updated',
      value: {
        target: { capability: 'host.save', input: { [name]: { kind: 'literal', value } } },
      },
    });
  }
  expect(apply(inputs, set(['target', 'input', 'meta'], 'x')).status).toBe('rejected');
  expect(apply(inputs, set(['target', 'input', 'other'], 'x')).status).toBe('rejected');
});

test('edits a typed literal and keeps the other expressions', () => {
  const input = { title: { kind: 'literal', value: 'Old' }, count: KEPT, legacy: KEPT } as const;
  const inputs = inputsFor(input);
  const edit = emitted(inputs, 'New').find(
    ({ path }) => path.join('.') === 'target.input.title.value',
  );
  if (!edit) throw new Error('No title editor was projected.');

  expect(apply(inputs, edit)).toEqual({
    status: 'updated',
    value: {
      target: {
        capability: 'host.save',
        input: { ...input, title: { kind: 'literal', value: 'New' } },
      },
    },
  });
  expect(JSON.stringify(project(inputs))).toContain('is not a number literal and is kept.');
});

test('keeps existing input when the selected capability declares other fields', () => {
  const inputs = inputsFor({ title: KEPT }, 'host.ping');

  expect(apply(inputs, set(['target', 'capability'], 'host.save'))).toEqual({
    status: 'updated',
    value: { target: { capability: 'host.save', input: { title: KEPT } } },
  });
});

type ReplaceValue = Extract<AnkhAuthoringDraftMutationRequest, { kind: 'set' }>['value'];

const replace = (
  path: readonly string[],
  value: ReplaceValue,
): AnkhAuthoringDraftMutationRequest => ({
  draftPath: DRAFT_PATH,
  eventName: 'press',
  kind: 'set',
  nodeId: 'cta',
  path,
  screenId: 'home',
  value,
});

/*** Address the input map through itself, its target and the draft root. */
function replacements(input: ReplaceValue) {
  const target = { capability: 'host.save', input };
  return [
    replace(['target', 'input'], input),
    replace(['target'], target),
    replace([], { target }),
  ];
}

test('rejects an ancestor replacement that carries an invalid expression', () => {
  const inputs = inputsFor({});

  for (const request of replacements({ meta: 'not-a-binding-expression' })) {
    expect(apply(inputs, request).status).toBe('rejected');
  }
});

test('does not introduce an absent unsupported field through an ancestor', () => {
  for (const inputs of [inputsFor(), inputsFor({})]) {
    for (const request of replacements({ meta: KEPT })) {
      expect(apply(inputs, request).status).toBe('rejected');
    }
  }
  // Only a target or root replacement can also switch away from a capability without fields.
  for (const request of replacements({ meta: KEPT }).slice(1)) {
    expect(apply(inputsFor(undefined, 'host.ping'), request).status).toBe('rejected');
  }
});

test('accepts valid replacements and removals while unsupported fields are absent', () => {
  const inputs = inputsFor({});
  const input = { title: { kind: 'literal', value: 'New' } };
  const value = { target: { capability: 'host.save', input } };

  for (const request of replacements(input)) {
    expect(apply(inputs, request)).toEqual({ status: 'updated', value });
  }
  expect(
    apply(inputsFor({ title: KEPT }), {
      draftPath: DRAFT_PATH,
      eventName: 'press',
      kind: 'unset',
      nodeId: 'cta',
      path: ['target', 'input'],
      screenId: 'home',
    }),
  ).toEqual({ status: 'updated', value: { target: { capability: 'host.save' } } });
});

test('keeps an existing unsupported expression through ancestor replacements', () => {
  const inputs = inputsFor({ meta: KEPT });

  for (const request of replacements({ meta: KEPT })) {
    expect(apply(inputs, request)).toEqual({
      status: 'updated',
      value: { target: { capability: 'host.save', input: { meta: KEPT } } },
    });
  }
});
