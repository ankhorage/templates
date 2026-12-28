import { expect, test } from 'bun:test';

import type { ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';
import { resolveBindingInputMapSync } from '@ankhorage/runtime/bindings';
import { isRecord } from '@ankhorage/utility/object';

import type {
  AnkhAuthoringDraftMutationRequest,
  ApplyAnkhAuthoringDraftMutationInput,
} from '../src/authoring';
import {
  applyAnkhAuthoringDraftMutation,
  createAnkhAuthoringConfiguration,
} from '../src/authoring';

import { isBindingInvocationEvent } from './fixtures/isBindingInvocation.js';

const CASES = [
  { type: 'Heading', name: 'level', current: 2, next: 3, undeclared: [7, '3'] },
  { type: 'Link', name: 'target', current: '_self', next: '_blank', undeclared: ['_top', 1] },
] as const;

/*** Compose the controls of one node exactly as a host does. */
function compose(
  node: UiNode,
  properties: Readonly<Record<string, unknown>>,
  registry: ComponentDataBindingRegistry = {},
) {
  const authoringInputs: ApplyAnkhAuthoringDraftMutationInput['authoringInputs'] = {
    draft: { capability: 'host.draft.apply', properties, statePath: ['authoring', 'draft'] },
    screenId: 'home',
  };
  const configuration = createAnkhAuthoringConfiguration({
    authoringInputs,
    componentDataBindingRegistry: registry,
    mutationCapabilities: {
      instancePropertyUpdate: 'templates.manifest.instance-property.update',
    },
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
    uiNode: node,
  });
  return { authoringInputs, configuration };
}

/*** Resolve the draft mutations Runtime would dispatch for one selected option. */
function emitted(configuration: ReturnType<typeof compose>['configuration'], option: string) {
  const event = { payload: { value: option } };
  return Object.values(configuration.dataBindings)
    .flatMap(({ events }) => Object.values(events ?? {}).flat())
    .filter(isBindingInvocationEvent)
    .filter(({ target }) => target.capability === 'host.draft.apply')
    .map(({ target }) =>
      resolveBindingInputMapSync(target.input, {
        capabilityValues: { 'radioGroup.valueChange': event, 'select.valueChange': event },
      }),
    )
    .filter(isRequest);
}

/*** Narrow a resolved event input to the public draft request shape. */
function isRequest(value: unknown): value is AnkhAuthoringDraftMutationRequest {
  return isRecord(value) && Array.isArray(value.draftPath);
}

/*** Find the availability reported for one property control. */
function control(configuration: ReturnType<typeof compose>['configuration'], name: string) {
  return configuration.authoringInputs.find((input) => input.name === name);
}

for (const { type, name, current, next, undeclared } of CASES) {
  const node: UiNode = { id: 'node', props: {}, type };

  test(`projects ${type}.${name} and applies its mutation with the literal type`, () => {
    const { authoringInputs, configuration } = compose(node, { [name]: current });
    const requests = emitted(configuration, String(next));

    expect(control(configuration, name)?.availability).toBe('available');
    expect(
      requests.map((request) =>
        applyAnkhAuthoringDraftMutation({
          authoringInputs,
          componentDataBindingRegistry: {},
          request,
          uiNode: node,
        }),
      ),
    ).toEqual([{ status: 'updated', value: next }]);
  });

  test(`rejects undeclared and bound ${type}.${name} drafts`, () => {
    const { authoringInputs, configuration } = compose(node, { [name]: current });
    const [request] = emitted(configuration, String(next));
    if (request?.kind !== 'set') throw new Error('No enum draft mutation was emitted.');
    const bound: ComponentDataBindingRegistry = {
      node: {
        componentId: 'node',
        componentType: type,
        props: { [name]: { value: { kind: 'literal', value: current } } },
      },
    };
    const apply = (value: number | string, registry: ComponentDataBindingRegistry = {}) =>
      applyAnkhAuthoringDraftMutation({
        authoringInputs,
        componentDataBindingRegistry: registry,
        request: { ...request, value },
        uiNode: node,
      }).status;

    expect(undeclared.map((value) => apply(value))).toEqual(undeclared.map(() => 'rejected'));
    expect(apply(next, bound)).toBe('rejected');
    expect(control(compose(node, { [name]: current }, bound).configuration, name)).toMatchObject({
      availability: 'unavailable',
    });
  });
}

test('keeps a theme-authorable enum unavailable', () => {
  const { configuration } = compose({ id: 'node', props: {}, type: 'Text' }, { variant: 'body' });

  expect(control(configuration, 'variant')).toMatchObject({
    availability: 'unavailable',
    reason: 'The property is not instance-authorable.',
  });
});
