import { expect, test } from 'bun:test';

import type { ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';
import { resolveBindingInputMapSync } from '@ankhorage/runtime/bindings';
import { isRecord } from '@ankhorage/utility/object';

import type {
  AnkhAuthoringDraftMutationRequest,
  ApplyAnkhAuthoringDraftMutationInput,
} from '../src/authoring';
import { isBindingInvocation } from './fixtures/isBindingInvocation.js';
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

/*** Find the composed control that carries one Runtime binding. */
function findControl(value: unknown, id: string): UiNode | undefined {
  if (isUiNode(value) && value.id === id) return value;
  const children = Array.isArray(value) ? value : isRecord(value) ? Object.values(value) : [];
  return children.map((child) => findControl(child, id)).find((node) => node !== undefined);
}

/*** Recognize a composed node inside the authoring configuration. */
function isUiNode(value: unknown): value is UiNode {
  return isRecord(value) && typeof value.id === 'string' && typeof value.type === 'string';
}

/***
 * List the payloads one control can emit: a Select reports one of its declared option values, a text
 * input reports the typed text, a switch reports its state and a button press carries no value.
 */
function payloads(control: UiNode, eventName: string, text: string) {
  if (eventName === 'press') return [{}];
  if (control.type === 'TextInput') return [{ value: text }];
  if (control.type === 'Switch') return [{ checked: false }, { checked: true }];
  const options: unknown = control.props?.options;
  if (control.type !== 'Select' || !Array.isArray(options)) {
    throw new Error(`No payload contract is described for ${control.type}.${eventName}.`);
  }
  return options
    .filter(isRecord)
    .map(({ value }) => value)
    .filter((value) => typeof value === 'string')
    .map((value) => ({ value }));
}

/*** Resolve every draft mutation emitted for one draft exactly as Runtime would dispatch it. */
function emitted(section: string, name: string, text = '') {
  const draftPath = ['authoring', 'draft', section, name];
  return Object.values(AUTHORED.dataBindings)
    .flatMap(({ componentId, events }) =>
      Object.entries(events ?? {}).flatMap(([eventName, bindings]) =>
        bindings
          .filter(
            ({ target }) => isBindingInvocation(target) && target.capability === 'host.draft.apply',
          )
          .flatMap(({ target }) => {
            const control = findControl(AUTHORED, componentId);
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

for (const [section, name, text] of [
  ['properties', 'children', 'Stop'],
  ['propBindings', 'disabled', ''],
  ['eventBindings', 'press', ''],
] as const) {
  test(`applies every emitted ${section} draft mutation`, () => {
    const requests = emitted(section, name, text);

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
