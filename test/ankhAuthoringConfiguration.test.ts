import { expect, test } from 'bun:test';

import type { UiNode } from '@ankhorage/contracts';

import { createAnkhAuthoringConfiguration } from '../src/authoring';

const configuration = () =>
  createAnkhAuthoringConfiguration({
    screenMetadata: { id: 'home', name: 'Home', title: 'Welcome' },
    screenRequirements: { capabilities: { cameraPreview: true } },
    statePaths: {
      screenMetadata: ['authoring', 'screenMetadata'],
      screenRequirements: ['authoring', 'screenRequirements'],
      theme: ['authoring', 'theme'],
    },
    theme: {
      dark: { harmony: 'monochromatic', primaryColor: '#312E81' },
      id: 'default',
      light: { harmony: 'monochromatic', primaryColor: '#4F46E5' },
      name: 'Default',
    },
  });

test('projects canonical screen and theme configuration with Runtime state bindings', () => {
  const authored = configuration();

  expect(authored.routes.map(({ id }) => id)).toEqual([
    'screens',
    'screen-detail',
    'media',
    'theme',
    'theme-colors',
    'theme-typography',
    'theme-spacing',
    'theme-radii',
    'theme-shadows',
    'theme-component',
    'theme-pattern',
    'properties',
    'bindings',
  ]);
  expect(authored.routes.find(({ id }) => id === 'screen-detail')).toMatchObject({
    availability: 'manifest-ready',
    pathname: '/ankh/screens/:screenId',
  });
  expect(
    authored.routes
      .filter(({ id }) => id === 'theme-component' || id === 'theme-pattern')
      .map(({ pathname }) => pathname),
  ).toEqual(['/ankh/theme/components/:recipeName', '/ankh/theme/patterns/:recipeName']);
  expect(authored.screens['screen-detail']).toMatchObject({
    id: 'ankh-screen-detail',
    type: 'Screen',
  });
  expect(authored.screens.theme).toMatchObject({ id: 'ankh-theme', type: 'Screen' });
  expect(findNode(authored.screens['screen-detail'], 'ankh-screen-metadata/id:control')).toEqual({
    id: 'ankh-screen-metadata/id:control',
    type: 'Text',
    props: {},
  });
  const state = {
    kind: 'state' as const,
    path: { kind: 'literal' as const, value: ['authoring', 'screenMetadata', 'id'] },
  };
  expect(authored.dataBindings['ankh-screen-metadata/id:control']).toEqual({
    componentId: 'ankh-screen-metadata/id:control',
    componentType: 'Text',
    props: { text: { value: state } },
  });
});

function findNode(root: UiNode | undefined, id: string): UiNode | undefined {
  if (root?.id === id) return root;
  return root?.children?.map((child) => findNode(child, id)).find((child) => child !== undefined);
}

test('keeps owner-gated routes explicit instead of presenting placeholder screens as available', () => {
  const authored = configuration();

  expect(authored.routes.find(({ id }) => id === 'properties')).toEqual({
    availability: 'unavailable',
    id: 'properties',
    pathname: '/ankh/properties/:nodeId',
    reason: 'The owner has not supplied a selected UiNode value and Runtime state path.',
  });
  expect(authored.routes.find(({ id }) => id === 'media')).toEqual({
    availability: 'unavailable',
    id: 'media',
    pathname: '/ankh/media',
    reason: 'The owner has not supplied a manifest for the media inventory and usage context.',
  });
  expect(authored.routes.find(({ id }) => id === 'theme-colors')).toEqual({
    availability: 'manifest-ready',
    id: 'theme-colors',
    pathname: '/ankh/theme/colors',
  });
  expect(authored.routes.find(({ id }) => id === 'theme-spacing')).toEqual({
    availability: 'unavailable',
    id: 'theme-spacing',
    pathname: '/ankh/theme/spacing',
    reason: 'The supplied ThemeConfig has no spacing token overrides.',
  });
  expect(authored.ownerGaps.some(({ routeIds }) => routeIds.includes('theme-colors'))).toBe(false);
  expect(authored.ownerGaps.find(({ routeIds }) => routeIds.includes('properties'))).toMatchObject({
    routeIds: ['properties'],
  });
  expect(authored.ownerGaps.find(({ routeIds }) => routeIds.includes('screens'))).toMatchObject({
    routeIds: ['screens'],
  });
});

const OWNER_VALUES_INPUT = {
  componentDataBindingRegistry: {
    title: {
      componentId: 'title',
      componentType: 'Text',
      props: { text: { value: { kind: 'literal', value: 'Welcome' } } },
    },
  },
  mutationCapabilities: {
    bindingEventAppend: 'templates.manifest.binding.event.append',
    bindingEventMove: 'templates.manifest.binding.event.move',
    bindingEventRemove: 'templates.manifest.binding.event.remove',
    bindingPropRemove: 'templates.manifest.binding.prop.remove',
    bindingPropUpsert: 'templates.manifest.binding.prop.upsert',
    instancePropertyUpdate: 'templates.manifest.instance-property.update',
    screenRemove: 'templates.manifest.screen.remove',
    screenUpsert: 'templates.manifest.screen.upsert',
  },
  mutationActions: {
    bindingEventAppend: {
      id: 'append-press',
      label: 'Append press action',
      input: {
        binding: { kind: 'literal', value: { target: { capability: 'navigator.navigate' } } },
        eventName: { kind: 'literal', value: 'press' },
        nodeId: { kind: 'literal', value: 'title' },
      },
    },
    bindingEventMove: {
      id: 'move-press',
      label: 'Move press action',
      input: {
        destinationIndex: { kind: 'literal', value: 0 },
        eventName: { kind: 'literal', value: 'press' },
        nodeId: { kind: 'literal', value: 'title' },
        sourceIndex: { kind: 'literal', value: 1 },
      },
    },
    bindingEventRemove: {
      id: 'remove-press',
      label: 'Remove press action',
      input: {
        eventName: { kind: 'literal', value: 'press' },
        index: { kind: 'literal', value: 0 },
        nodeId: { kind: 'literal', value: 'title' },
      },
    },
    bindingPropRemove: {
      id: 'remove-text-binding',
      label: 'Remove text binding',
      input: {
        nodeId: { kind: 'literal', value: 'title' },
        propName: { kind: 'literal', value: 'text' },
      },
    },
    bindingPropUpsert: {
      id: 'upsert-text-binding',
      label: 'Bind text',
      input: {
        binding: { kind: 'literal', value: { value: { kind: 'literal', value: 'Welcome' } } },
        nodeId: { kind: 'literal', value: 'title' },
        propName: { kind: 'literal', value: 'text' },
      },
    },
    instancePropertyUpdate: {
      id: 'update-title-text',
      label: 'Set title text',
      input: {
        nodeId: { kind: 'literal', value: 'title' },
        property: { kind: 'literal', value: 'text' },
        screenId: { kind: 'literal', value: 'home' },
        value: { kind: 'literal', value: 'Updated title' },
      },
    },
    screenRemove: {
      id: 'remove-home',
      label: 'Remove home',
      input: { screenId: { kind: 'literal', value: 'home' } },
    },
    screenUpsert: {
      id: 'upsert-home',
      label: 'Upsert home',
      input: {
        screen: {
          kind: 'literal',
          value: { id: 'home', name: 'Home', root: { id: 'home-root', props: {}, type: 'View' } },
        },
      },
    },
  },
  screenMetadata: { id: 'home', name: 'Home' },
  screenRegistry: {
    home: {
      id: 'home',
      name: 'Home',
      root: { id: 'home-root', props: {}, type: 'View' },
    },
  },
  screenRequirements: {},
  statePaths: {
    componentDataBindingRegistry: ['authoring', 'bindings'],
    screenMetadata: ['authoring', 'screenMetadata'],
    screenRegistry: ['authoring', 'screens'],
    screenRequirements: ['authoring', 'screenRequirements'],
    theme: ['authoring', 'theme'],
    uiNode: ['authoring', 'selectedNode'],
  },
  theme: {
    dark: { harmony: 'monochromatic', primaryColor: '#312E81' },
    id: 'default',
    light: { harmony: 'monochromatic', primaryColor: '#4F46E5' },
    name: 'Default',
  },
  uiNode: { id: 'title', props: { text: 'Welcome' }, type: 'Text' },
} satisfies Parameters<typeof createAnkhAuthoringConfiguration>[0];

const MUTATION_CONTEXT = {
  input: {
    projectId: { kind: 'literal', value: 'project-1' },
    revisionId: { kind: 'literal', value: 'revision-1' },
  },
} as const;

const ownerValuesConfiguration = (withContext = true) =>
  createAnkhAuthoringConfiguration({
    ...OWNER_VALUES_INPUT,
    ...(withContext ? { mutationContext: MUTATION_CONTEXT } : {}),
  });

test('projects supplied registry, selected node, and bindings through their canonical descriptor roots', () => {
  const authored = ownerValuesConfiguration();

  expectAuthoringSurfaces(authored);
  expectAuthoringActions(authored);
  expectAuthoringActionBindings(authored);
});

function expectAuthoringSurfaces(authored: ReturnType<typeof ownerValuesConfiguration>): void {
  const availableRoutes = authored.routes
    .filter(({ availability }) => availability === 'manifest-ready')
    .map(({ id }) => id);
  expect(availableRoutes).toContain('screens');
  expect(availableRoutes).toContain('properties');
  expect(availableRoutes).toContain('bindings');
  expect(authored.screens.screens).toMatchObject({ id: 'ankh-screens', type: 'Screen' });
  expect(authored.screens.properties).toMatchObject({ id: 'ankh-properties', type: 'Screen' });
  expect(authored.screens.bindings).toMatchObject({ id: 'ankh-bindings', type: 'Screen' });
  expect(
    authored.dataBindings['ankh-screen-remove-desktop-home']?.events?.press?.[0]?.target,
  ).toEqual({
    capability: 'templates.manifest.screen.remove',
    input: { ...MUTATION_CONTEXT.input, screenId: { kind: 'literal', value: 'home' } },
  });
  expect(authored.dataBindings['ankh-ui-node/props:control']).toBeUndefined();
  expect(authored.manifestMutationCapabilities).toEqual([
    'templates.manifest.screen.upsert',
    'templates.manifest.screen.remove',
    'templates.manifest.instance-property.update',
    'templates.manifest.binding.prop.upsert',
    'templates.manifest.binding.prop.remove',
    'templates.manifest.binding.event.append',
    'templates.manifest.binding.event.remove',
    'templates.manifest.binding.event.move',
  ]);
}

function expectAuthoringActions(authored: ReturnType<typeof ownerValuesConfiguration>): void {
  expect(
    authored.operationActions.map(({ availability, operation }) => ({ availability, operation })),
  ).toEqual([
    { availability: 'available', operation: 'screenUpsert' },
    { availability: 'available', operation: 'screenRemove' },
    { availability: 'available', operation: 'instancePropertyUpdate' },
    { availability: 'available', operation: 'bindingPropUpsert' },
    { availability: 'available', operation: 'bindingPropRemove' },
    { availability: 'available', operation: 'bindingEventAppend' },
    { availability: 'available', operation: 'bindingEventRemove' },
    { availability: 'available', operation: 'bindingEventMove' },
  ]);
}

function expectAuthoringActionBindings(
  authored: ReturnType<typeof ownerValuesConfiguration>,
): void {
  expect(authored.dataBindings['update-title-text']?.events?.press?.[0]?.target).toEqual({
    capability: 'templates.manifest.instance-property.update',
    input: {
      nodeId: { kind: 'literal', value: 'title' },
      projectId: { kind: 'literal', value: 'project-1' },
      property: { kind: 'literal', value: 'text' },
      revisionId: { kind: 'literal', value: 'revision-1' },
      screenId: { kind: 'literal', value: 'home' },
      value: { kind: 'literal', value: 'Updated title' },
    },
  });
}

test('does not render configured mutation actions without explicit host context', () => {
  const authored = ownerValuesConfiguration(false);

  expect(authored.operationActions).toContainEqual({
    availability: 'unavailable',
    operation: 'instancePropertyUpdate',
    reason: 'The host has not supplied capability context for this operation.',
  });
  expect(authored.dataBindings['update-title-text']).toBeUndefined();
});
