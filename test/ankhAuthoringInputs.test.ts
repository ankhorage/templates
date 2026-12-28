import { expect, test } from 'bun:test';

import type { ComponentDataBinding } from '@ankhorage/contracts';
import { readOwnProperty } from '@ankhorage/utility/object';

import { createAnkhAuthoringConfiguration } from '../src/authoring';

import { isBindingInvocation, isBindingInvocationEvent } from './fixtures/isBindingInvocation.js';

type Input = Parameters<typeof createAnkhAuthoringConfiguration>[0];

const literal = <TValue>(value: TValue) => ({ kind: 'literal', value }) as const;
const action = (capability: 'navigator.back' | 'navigator.navigate') => ({
  target: { capability },
});

const INPUT = {
  authoringInputs: {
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
      eventBindings: { press: action('navigator.navigate') },
      propBindings: { disabled: { value: { kind: 'literal', value: true } } },
      properties: { children: 'Go' },
      statePath: ['authoring', 'draft'],
    },
    screenId: 'home',
  },
  componentDataBindingRegistry: {
    cta: {
      componentId: 'cta',
      componentType: 'Button',
      events: { press: [action('navigator.back'), action('navigator.navigate')] },
      props: { inverted: { value: { kind: 'literal', value: true } } },
    },
  },
  mutationCapabilities: {
    bindingEventAppend: 'templates.manifest.binding.event.append',
    bindingEventMove: 'templates.manifest.binding.event.move',
    bindingEventRemove: 'templates.manifest.binding.event.remove',
    bindingPropRemove: 'templates.manifest.binding.prop.remove',
    bindingPropUpsert: 'templates.manifest.binding.prop.upsert',
    instancePropertyUpdate: 'templates.manifest.instance-property.update',
  },
  mutationContext: { input: { projectId: literal('project-1') } },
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
  uiNode: { id: 'cta', props: {}, type: 'Button' },
} satisfies Input;

const DRAFT = INPUT.authoringInputs.draft;

const configure = (overrides: Partial<Input> = {}) =>
  createAnkhAuthoringConfiguration({ ...INPUT, ...overrides });

const targetOf = (authored: ReturnType<typeof configure>, id: string) =>
  readOwnProperty<ComponentDataBinding>(authored.dataBindings, id)?.events?.press?.[0]?.target;

const draftValue = (...path: string[]) => ({
  kind: 'state' as const,
  path: literal(['authoring', 'draft', ...path]),
});

const identity = { nodeId: literal('cta'), screenId: literal('home') };

test('submits host drafts through the operation-specific requests', () => {
  const authored = configure();
  const context = { ...identity, projectId: literal('project-1') };

  expect(targetOf(authored, 'ankh-input-property-cta-children')).toEqual({
    capability: 'templates.manifest.instance-property.update',
    input: {
      ...context,
      property: literal('children'),
      value: draftValue('properties', 'children'),
    },
  });
  expect(targetOf(authored, 'ankh-input-prop-cta-disabled')).toEqual({
    capability: 'templates.manifest.binding.prop.upsert',
    input: {
      ...context,
      binding: draftValue('propBindings', 'disabled'),
      propName: literal('disabled'),
    },
  });
  expect(targetOf(authored, 'ankh-input-event-cta-press')).toEqual({
    capability: 'templates.manifest.binding.event.append',
    input: {
      ...context,
      binding: draftValue('eventBindings', 'press'),
      eventName: literal('press'),
    },
  });
});

test('routes draft edits only to the host draft capability with canonical identity', () => {
  const authored = configure();
  const draftTargets = Object.values(authored.dataBindings)
    .filter(({ componentId }) => componentId.startsWith('ankh-draft-'))
    .flatMap(({ events }) => Object.values(events ?? {}).flat());

  expect(draftTargets.length).toBeGreaterThan(0);
  expect(
    draftTargets.every(
      ({ target }) =>
        isBindingInvocation(target) &&
        (target.capability === 'host.draft.apply' || target.capability === 'state.set'),
    ),
  ).toBe(true);
  expect(
    draftTargets
      .filter(isBindingInvocationEvent)
      .find(({ target }) => target.capability === 'host.draft.apply')?.target.input,
  ).toMatchObject(identity);
});

test('keeps existing actions in order with adjacent moves only', () => {
  const authored = configure();

  expect(
    authored.authoringInputs
      .filter(({ index }) => index !== undefined)
      .map(({ index, operation }) => [operation, index]),
  ).toEqual([
    ['bindingEventRemove', 0],
    ['bindingEventMove', 0],
    ['bindingEventRemove', 1],
    ['bindingEventMove', 1],
  ]);
  const target = targetOf(authored, 'ankh-input-event-move-cta-press-1-0');
  expect(
    target !== undefined && isBindingInvocation(target) ? target.input : undefined,
  ).toMatchObject({
    destinationIndex: literal(0),
    sourceIndex: literal(1),
  });
});

test('reports bound, unsupported and undrafted controls without rendering them', () => {
  const authored = configure();
  const reason = (name: string) =>
    authored.authoringInputs.find(
      (input) => input.operation === 'instancePropertyUpdate' && input.name === name,
    )?.reason;

  expect(reason('inverted')).toBe('The property is bound and cannot be replaced with a literal.');
  expect(reason('disabled')).toBe('The property is not instance-authorable.');
  expect(authored.dataBindings['ankh-input-property-cta-inverted']).toBeUndefined();
  expect(
    authored.authoringInputs.find(
      (input) => input.operation === 'bindingPropUpsert' && input.name === 'loading',
    )?.reason,
  ).toBe('The host has not supplied a draft value.');
});

const { mutationContext: _context, ...WITHOUT_CONTEXT } = INPUT;

test('requires capability, request context and draft values before enabling inputs', () => {
  for (const authored of [
    createAnkhAuthoringConfiguration(WITHOUT_CONTEXT),
    configure({ mutationCapabilities: {} }),
    configure({ authoringInputs: { screenId: 'home' } }),
  ]) {
    expect(authored.dataBindings['ankh-input-property-cta-children']).toBeUndefined();
    expect(Object.keys(authored.dataBindings).some((id) => id.startsWith('ankh-draft-'))).toBe(
      false,
    );
  }
});

test('rejects a draft target that Runtime binding metadata does not offer', () => {
  const authored = configure({
    authoringInputs: {
      ...INPUT.authoringInputs,
      draft: { ...DRAFT, eventBindings: { press: action('navigator.back') } },
    },
  });

  expect(
    authored.authoringInputs.find(({ operation }) => operation === 'bindingEventAppend'),
  ).toMatchObject({ availability: 'unavailable', name: 'press' });
});
