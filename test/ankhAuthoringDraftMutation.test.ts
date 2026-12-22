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

const AUTHORING_INPUTS = {
  bindingCapabilities: {
    apis: {},
    capabilities: [
      {
        access: ['invoke'],
        binding: { bindableAs: ['target'], kind: 'action' },
        id: 'navigator.navigate',
        owner: '@ankhorage/navigator',
      },
    ],
  },
  draft: {
    capability: 'host.draft.apply',
    eventBindings: { press: { target: { capability: 'navigator.navigate' } } },
    propBindings: { disabled: { value: { kind: 'literal', value: true } } },
    properties: { children: 'Go' },
    statePath: ['authoring', 'draft'],
  },
  screenId: 'home',
} satisfies ApplyAnkhAuthoringDraftMutationInput['authoringInputs'];

const NODE: UiNode = { id: 'cta', props: {}, type: 'Button' };
const REGISTRY: ComponentDataBindingRegistry = {};

const AUTHORED = createAnkhAuthoringConfiguration({
  authoringInputs: AUTHORING_INPUTS,
  componentDataBindingRegistry: REGISTRY,
  mutationCapabilities: {
    bindingEventAppend: 'templates.manifest.binding.event.append',
    bindingPropUpsert: 'templates.manifest.binding.prop.upsert',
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
  uiNode: NODE,
});

/*** Resolve every draft mutation emitted for one draft exactly as Runtime would dispatch it. */
function emitted(section: string, name: string, eventValue: boolean | string) {
  const draftPath = ['authoring', 'draft', section, name];
  return Object.values(AUTHORED.dataBindings)
    .flatMap(({ events }) => Object.values(events ?? {}).flat())
    .filter(({ target }) => target.capability === 'host.draft.apply')
    .map(({ target }) => {
      const event = { payload: { value: eventValue } };
      return resolveBindingInputMapSync(target.input, {
        capabilityValues: {
          'select.valueChange': event,
          'switch.valueChange': event,
          'textInput.changeText': event,
        },
      });
    })
    .filter(isRequest)
    .filter((request) => request.draftPath.join('.') === draftPath.join('.'));
}

/*** Narrow a resolved event input to the public draft request shape. */
function isRequest(value: unknown): value is AnkhAuthoringDraftMutationRequest {
  return isRecord(value) && Array.isArray(value.draftPath);
}

const apply = (
  request: AnkhAuthoringDraftMutationRequest,
  overrides: Partial<ApplyAnkhAuthoringDraftMutationInput> = {},
) =>
  applyAnkhAuthoringDraftMutation({
    authoringInputs: AUTHORING_INPUTS,
    componentDataBindingRegistry: REGISTRY,
    request,
    uiNode: NODE,
    ...overrides,
  });

const identity = { nodeId: 'cta', screenId: 'home' };

const eventCapability = (value: string): AnkhAuthoringDraftMutationRequest => ({
  ...identity,
  draftPath: ['authoring', 'draft', 'eventBindings', 'press'],
  eventName: 'press',
  kind: 'set',
  path: ['target', 'capability'],
  value,
});

for (const [section, name, eventValue] of [
  ['properties', 'children', 'Stop'],
  ['propBindings', 'disabled', false],
  ['eventBindings', 'press', 'navigator.navigate'],
] as const) {
  test(`applies every emitted ${section} draft mutation`, () => {
    const requests = emitted(section, name, eventValue);

    expect(requests.length).toBeGreaterThan(0);
    expect(requests.map((request) => apply(request).status)).toEqual(requests.map(() => 'updated'));
  });
}

test('returns the next value without changing the host draft', () => {
  const [request] = emitted('properties', 'children', 'Stop');
  if (!request) throw new Error('No property draft mutation was emitted.');

  expect(apply(request)).toEqual({ status: 'updated', value: 'Stop' });
  expect(AUTHORING_INPUTS.draft.properties.children).toBe('Go');
});

test('retains the Runtime-derived event target restriction', () => {
  expect(apply(eventCapability('navigator.navigate')).status).toBe('updated');
  expect(apply(eventCapability('navigator.back')).status).toBe('rejected');
});

test('rejects another target, an unpublished name and a bound property', () => {
  const [request] = emitted('properties', 'children', 'Stop');
  if (!request) throw new Error('No property draft mutation was emitted.');
  const bound: ComponentDataBindingRegistry = {
    cta: {
      componentId: 'cta',
      componentType: 'Button',
      props: { children: { value: { kind: 'literal', value: 'Bound' } } },
    },
  };

  for (const result of [
    apply({ ...request, nodeId: 'other' }),
    apply({ ...request, screenId: 'other' }),
    apply({ ...request, draftPath: ['elsewhere', 'properties', 'children'] }),
    apply({ ...request, draftPath: ['authoring', 'draft', 'properties', 'toString'] }),
    apply(request, { componentDataBindingRegistry: bound }),
  ]) {
    expect(result.status).toBe('rejected');
  }
});
