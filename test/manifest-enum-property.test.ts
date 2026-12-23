import { expect, test } from 'bun:test';

import type { AppManifest, ComponentDataBindingRegistry, ScreenSpec } from '@ankhorage/contracts';

import { resolveTemplate, updateManifestUiNodeProperty } from '../src';

const enumScreen: ScreenSpec = {
  id: 'home',
  name: 'Home',
  root: {
    id: 'screen',
    type: 'Screen',
    children: [
      { id: 'heading', type: 'Heading', props: { level: 2, text: 'Title' } },
      { id: 'link', type: 'Link', props: {} },
      { id: 'select', type: 'Select', props: {} },
      { id: 'text', type: 'Text', props: { text: 'Body' } },
      { id: 'view', type: 'View', props: {} },
    ],
  },
};

const manifest = (dataBindings?: ComponentDataBindingRegistry): AppManifest => {
  const base = resolveTemplate('games', 'grossmeister').createAppManifest();
  return {
    ...base,
    screens: { ...base.screens, home: enumScreen },
    ...(dataBindings ? { dataBindings } : {}),
  };
};

test('updates declared numeric and string enum members without changing their literal type', () => {
  const authored = manifest();

  for (const level of [1, 2, 3, 4, 5, 6]) {
    const updated = updateManifestUiNodeProperty(authored, {
      nodeId: 'heading',
      property: 'level',
      value: level,
    });
    if (updated.status !== 'updated') throw new Error('Expected manifest update.');
    expect(updated.resolved.node.props?.level).toBe(level);
  }
  expect(
    updateManifestUiNodeProperty(authored, {
      nodeId: 'link',
      property: 'target',
      value: '_blank',
    }),
  ).toMatchObject({ status: 'updated', resolved: { node: { props: { target: '_blank' } } } });
  expect(authored.screens.home?.root.children?.[0]?.props?.level).toBe(2);
});

test('rejects values that are not exact declared enum members', () => {
  const authored = manifest();

  for (const value of [0, 7, 1.5, Number.NaN, '1', true, null, undefined, [1], { level: 1 }]) {
    expect(
      updateManifestUiNodeProperty(authored, { nodeId: 'heading', property: 'level', value }),
    ).toMatchObject({ status: 'rejected', diagnostics: [{ code: 'invalid-property-value' }] });
  }
  expect(
    updateManifestUiNodeProperty(authored, {
      nodeId: 'link',
      property: 'target',
      value: '_top',
    }),
  ).toMatchObject({ status: 'rejected', diagnostics: [{ code: 'invalid-property-value' }] });
});

test('rejects bound, theme-authorable, and authority-free enum properties', () => {
  const authored = manifest({
    heading: {
      componentId: 'heading',
      props: { level: { value: { kind: 'literal', value: 3 } } },
    },
  });

  for (const [nodeId, property, value, code] of [
    ['heading', 'level', 1, 'bound-property'],
    ['text', 'variant', 'body', 'non-instance-property'],
    ['view', 'direction', 'row', 'non-instance-property'],
  ] as const) {
    expect(updateManifestUiNodeProperty(authored, { nodeId, property, value })).toMatchObject({
      status: 'rejected',
      diagnostics: [{ code }],
    });
  }
});

test('restricts a string property to the enum list its metadata declares', () => {
  const authored = manifest();
  const update = (value: unknown) =>
    updateManifestUiNodeProperty(authored, {
      nodeId: 'select',
      property: 'labelWeight',
      value,
    });

  for (const value of ['semiBold', 'bold']) {
    expect(update(value)).toMatchObject({
      status: 'updated',
      resolved: { node: { props: { labelWeight: value } } },
    });
  }
  for (const value of ['regular', 'Bold', 'bold ', '', 700, null]) {
    expect(update(value)).toMatchObject({
      status: 'rejected',
      diagnostics: [{ code: 'invalid-property-value' }],
    });
  }
});

test('leaves a string property without an enum list unrestricted', () => {
  expect(
    updateManifestUiNodeProperty(manifest(), {
      nodeId: 'text',
      property: 'text',
      value: 'Any text at all',
    }),
  ).toMatchObject({ status: 'updated' });
});

test('rejects a declared string enum member for a bound property', () => {
  const bound: ComponentDataBindingRegistry = {
    select: {
      componentId: 'select',
      componentType: 'Select',
      props: { labelWeight: { value: { kind: 'literal', value: 'bold' } } },
    },
  };

  expect(
    updateManifestUiNodeProperty(manifest(bound), {
      nodeId: 'select',
      property: 'labelWeight',
      value: 'semiBold',
    }),
  ).toMatchObject({ status: 'rejected', diagnostics: [{ code: 'bound-property' }] });
});
