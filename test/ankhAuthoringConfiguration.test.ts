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
    reason: 'Templates has no selected-node value and metadata state binding.',
  });
  expect(authored.routes.find(({ id }) => id === 'media')?.availability).toBe('unavailable');
  expect(authored.ownerGaps.find(({ routeIds }) => routeIds.includes('properties'))).toMatchObject({
    routeIds: ['properties', 'bindings'],
  });
  expect(authored.ownerGaps.find(({ routeIds }) => routeIds.includes('screens'))).toMatchObject({
    routeIds: ['screens'],
  });
});
