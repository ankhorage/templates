import { expect, test } from 'bun:test';

import type { AppManifest, ComponentDataBindingRegistry, ScreenSpec } from '@ankhorage/contracts';

import { resolveManifestUiNode, resolveTemplate, updateManifestUiNodeProperty } from '../src';

const authoringScreen: ScreenSpec = {
  id: 'home',
  name: 'Home',
  root: {
    id: 'screen',
    type: 'Screen',
    children: [
      { id: 'text', type: 'Text', props: { text: 'Before' } },
      { id: 'button', type: 'Button', props: { children: 'Continue' } },
      { id: 'view', type: 'View', props: { inverted: false } },
      { id: 'breadcrumbs', type: 'Breadcrumbs', props: { maxItems: 3 } },
      { id: 'image', type: 'Image', props: { source: { mediaId: 'hero' } } },
    ],
    repeat: {
      source: { kind: 'literal', value: [] },
      empty: [{ id: 'heading', type: 'Heading', props: { text: 'Empty' } }],
    },
  },
};

const manifest = (dataBindings?: ComponentDataBindingRegistry): AppManifest => {
  const base = resolveTemplate('games', 'grossmeister').createAppManifest();
  return {
    ...base,
    screens: {
      ...base.screens,
      home: authoringScreen,
    },
    ...(dataBindings ? { dataBindings } : {}),
  };
};

test('resolves child and repeat empty-state nodes through the canonical traversal', () => {
  const authored = manifest();

  expect(resolveManifestUiNode(authored, 'text')).toMatchObject({
    status: 'resolved',
    resolved: { path: 'screens.home.root.children[0]', screenId: 'home' },
  });
  expect(resolveManifestUiNode(authored, 'heading')).toMatchObject({
    status: 'resolved',
    resolved: { path: 'screens.home.root.repeat.empty[0]', screenId: 'home' },
  });
});

test('updates metadata-authorable Text, Heading, and Button content without mutating input', () => {
  const authored = manifest({
    text: {
      componentId: 'text',
      props: { i18nKey: { value: { kind: 'literal', value: 'home.greeting' } } },
    },
  });
  const text = updateManifestUiNodeProperty(authored, {
    nodeId: 'text',
    property: 'text',
    value: 'After',
  });
  const heading =
    text.status === 'updated'
      ? updateManifestUiNodeProperty(text.manifest, {
          nodeId: 'heading',
          property: 'text',
          value: 'No results',
        })
      : text;
  const button =
    heading.status === 'updated'
      ? updateManifestUiNodeProperty(heading.manifest, {
          nodeId: 'button',
          property: 'children',
          value: 'Save',
        })
      : heading;

  expect(button).toMatchObject({ status: 'updated', diagnostics: [] });
  if (button.status !== 'updated') throw new Error('Expected manifest update.');
  expect(button.resolved.node.props?.children).toBe('Save');
  expect(resolveManifestUiNode(button.manifest, 'text')).toMatchObject({
    status: 'resolved',
    resolved: { node: { props: { text: 'After' } } },
  });
  expect(resolveManifestUiNode(button.manifest, 'heading')).toMatchObject({
    status: 'resolved',
    resolved: { node: { props: { text: 'No results' } } },
  });
  expect(resolveManifestUiNode(button.manifest, 'button')).toMatchObject({
    status: 'resolved',
    resolved: { node: { props: { children: 'Save' } } },
  });
  expect(authored.screens.home?.root.children?.[0]?.props?.text).toBe('Before');
  expect(button.manifest.dataBindings).toBe(authored.dataBindings);
});

test('updates published instance-authorable boolean and finite number literals', () => {
  const authored = manifest();
  const inverted = updateManifestUiNodeProperty(authored, {
    nodeId: 'view',
    property: 'inverted',
    value: true,
  });

  expect(inverted).toMatchObject({
    status: 'updated',
    resolved: { node: { props: { inverted: true } } },
  });
  expect(
    updateManifestUiNodeProperty(authored, {
      nodeId: 'breadcrumbs',
      property: 'maxItems',
      value: 5,
    }),
  ).toMatchObject({ status: 'updated', resolved: { node: { props: { maxItems: 5 } } } });
  expect(
    updateManifestUiNodeProperty(authored, {
      nodeId: 'view',
      property: 'inverted',
      value: 1,
    }),
  ).toMatchObject({ status: 'rejected', diagnostics: [{ code: 'invalid-property-value' }] });
  expect(
    updateManifestUiNodeProperty(authored, {
      nodeId: 'breadcrumbs',
      property: 'maxItems',
      value: Number.NaN,
    }),
  ).toMatchObject({ status: 'rejected', diagnostics: [{ code: 'invalid-property-value' }] });
});

test('resolves and updates duplicate IDs only within one unambiguous selected screen', () => {
  const base = manifest();
  const selected: ScreenSpec = {
    id: 'selected',
    name: 'Company list',
    root: {
      id: 'company-list-root',
      type: 'Screen',
      children: [{ id: 'company-title', type: 'Text', props: { text: 'List title' } }],
    },
  };
  const detail: ScreenSpec = {
    id: 'detail',
    name: 'Company detail',
    root: {
      id: 'company-detail-root',
      type: 'Screen',
      children: [{ id: 'company-title', type: 'Text', props: { text: 'Detail title' } }],
    },
  };
  const qualified: AppManifest = {
    ...base,
    screens: { ...base.screens, selected, detail },
  };

  expect(resolveManifestUiNode(qualified, 'company-title')).toMatchObject({
    status: 'rejected',
    diagnostics: [{ code: 'ambiguous-node' }],
  });
  expect(resolveManifestUiNode(qualified, 'company-title', 'detail')).toMatchObject({
    status: 'resolved',
    resolved: { path: 'screens.detail.root.children[0]', screenId: 'detail' },
  });

  const updated = updateManifestUiNodeProperty(qualified, {
    nodeId: 'company-title',
    screenId: 'selected',
    property: 'text',
    value: 'Updated list title',
  });

  expect(updated).toMatchObject({
    status: 'updated',
    resolved: { node: { props: { text: 'Updated list title' } }, screenId: 'selected' },
  });
  if (updated.status !== 'updated') throw new Error('Expected selected screen update.');
  expect(updated.manifest.screens.selected?.root.children?.[0]?.props?.text).toBe(
    'Updated list title',
  );
  expect(updated.manifest.screens.detail).toBe(qualified.screens.detail);
  expect(updated.manifest.navigator).toBe(qualified.navigator);
});

test('rejects stale screens and duplicate IDs within a selected screen', () => {
  const base = manifest();
  const duplicateInSelected: AppManifest = {
    ...base,
    screens: {
      ...base.screens,
      selected: {
        id: 'selected',
        name: 'Selected',
        root: {
          id: 'selected-root',
          type: 'Screen',
          children: [
            { id: 'company-title', type: 'Text', props: { text: 'First' } },
            { id: 'company-title', type: 'Text', props: { text: 'Second' } },
          ],
        },
      },
    },
  };

  expect(resolveManifestUiNode(base, 'company-title', 'gone')).toMatchObject({
    status: 'rejected',
    diagnostics: [{ code: 'missing-screen' }],
  });
  expect(resolveManifestUiNode(duplicateInSelected, 'company-title', 'selected')).toMatchObject({
    status: 'rejected',
    diagnostics: [{ code: 'ambiguous-node' }],
  });
  expect(
    updateManifestUiNodeProperty(
      manifest({
        text: {
          componentId: 'text',
          props: { text: { value: { kind: 'literal', value: 'Bound title' } } },
        },
      }),
      {
        nodeId: 'text',
        screenId: 'home',
        property: 'text',
        value: 'Replacement',
      },
    ),
  ).toMatchObject({ status: 'rejected', diagnostics: [{ code: 'bound-property' }] });
});

test('rejects stale, ambiguous, and unknown component targets without a manifest', () => {
  const authored = manifest({
    text: {
      componentId: 'text',
      props: { text: { value: { kind: 'literal', value: 'Bound' } } },
    },
  });
  const { home } = authored.screens;
  if (!home) throw new Error('Expected authoring screen.');
  const duplicate: AppManifest = {
    ...authored,
    screens: {
      ...authored.screens,
      duplicate: {
        ...home,
        id: 'duplicate',
        name: 'Duplicate',
        root: { id: 'text', type: 'Text', props: { text: 'Duplicate' } },
      },
    },
  };
  const unknownComponent: AppManifest = {
    ...authored,
    screens: {
      ...authored.screens,
      unknown: {
        ...home,
        id: 'unknown',
        name: 'Unknown',
        root: { id: 'mystery', type: 'Mystery', props: { text: 'Mystery' } },
      },
    },
  };

  expect(resolveManifestUiNode(authored, 'gone')).toMatchObject({
    status: 'rejected',
    diagnostics: [{ code: 'missing-node' }],
  });
  expect(resolveManifestUiNode(duplicate, 'text')).toMatchObject({
    status: 'rejected',
    diagnostics: [{ code: 'ambiguous-node' }],
  });
  expect(
    updateManifestUiNodeProperty(unknownComponent, {
      nodeId: 'mystery',
      property: 'text',
      value: 'Edited',
    }),
  ).toMatchObject({ status: 'rejected', diagnostics: [{ code: 'unknown-component' }] });
});

test('rejects unknown, non-instance, bound, and invalid property edits without a manifest', () => {
  const authored = manifest({
    text: {
      componentId: 'text',
      props: { text: { value: { kind: 'literal', value: 'Bound' } } },
    },
  });
  for (const [property, value, code] of [
    ['unknown', 'value', 'unknown-property'],
    ['variant', 'body', 'non-instance-property'],
    ['text', 1, 'bound-property'],
  ] as const) {
    expect(
      updateManifestUiNodeProperty(authored, { nodeId: 'text', property, value }),
    ).toMatchObject({ status: 'rejected', diagnostics: [{ code }] });
  }
  expect(
    updateManifestUiNodeProperty(manifest(), {
      nodeId: 'text',
      property: 'text',
      value: 1,
    }),
  ).toMatchObject({ status: 'rejected', diagnostics: [{ code: 'invalid-property-value' }] });
  expect(
    updateManifestUiNodeProperty(manifest(), {
      nodeId: 'image',
      property: 'source',
      value: { mediaId: 'replacement' },
    }),
  ).toMatchObject({ status: 'rejected', diagnostics: [{ code: 'invalid-property-value' }] });
});
