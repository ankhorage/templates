import { expect, test } from 'bun:test';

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
  expect(authored.dataBindings['ankh-screen-metadata/id:control']?.props?.value).toEqual({
    value: {
      kind: 'state',
      path: { kind: 'literal', value: ['authoring', 'screenMetadata', 'id'] },
    },
  });
});

test('keeps owner-gated routes explicit instead of presenting placeholder screens as available', () => {
  const authored = configuration();

  expect(authored.routes.find(({ id }) => id === 'properties')).toEqual({
    availability: 'unavailable',
    id: 'properties',
    pathname: '/ankh/properties/:nodeId',
    reason: 'The owner has not supplied a selected UiNode value and Runtime state path.',
  });
  expect(authored.routes.find(({ id }) => id === 'media')?.availability).toBe('unavailable');
  expect(authored.ownerGaps.find(({ routeIds }) => routeIds.includes('properties'))).toMatchObject({
    routeIds: ['properties'],
  });
  expect(authored.ownerGaps.find(({ routeIds }) => routeIds.includes('screens'))).toMatchObject({
    routeIds: ['screens'],
  });
});

const ownerValuesConfiguration = () =>
  createAnkhAuthoringConfiguration({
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
  });

test('projects supplied registry, selected node, and bindings through their canonical descriptor roots', () => {
  const authored = ownerValuesConfiguration();

  expect(
    authored.routes
      .filter(({ availability }) => availability === 'manifest-ready')
      .map(({ id }) => id),
  ).toContain('screens');
  expect(
    authored.routes
      .filter(({ availability }) => availability === 'manifest-ready')
      .map(({ id }) => id),
  ).toContain('properties');
  expect(
    authored.routes
      .filter(({ availability }) => availability === 'manifest-ready')
      .map(({ id }) => id),
  ).toContain('bindings');
  expect(authored.screens.screens).toMatchObject({ id: 'ankh-screens', type: 'Screen' });
  expect(authored.screens.properties).toMatchObject({ id: 'ankh-properties', type: 'Screen' });
  expect(authored.screens.bindings).toMatchObject({ id: 'ankh-bindings', type: 'Screen' });
  expect(authored.dataBindings['ankh-screen-registry/home/name:control']?.props?.value).toEqual({
    value: {
      kind: 'state',
      path: { kind: 'literal', value: ['authoring', 'screens', 'home', 'name'] },
    },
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
});
