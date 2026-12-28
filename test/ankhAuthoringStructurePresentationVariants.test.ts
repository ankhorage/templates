import { expect, test } from 'bun:test';

import type { UiNode } from '@ankhorage/contracts';

import {
  createAnkhAuthoringConfiguration,
  type CreateAnkhAuthoringConfigurationInput,
} from '../src/authoring';

const INPUT = {
  screenMetadata: { id: 'home', name: 'Home', title: 'Welcome' },
  screenRequirements: {},
  statePaths: {
    screenMetadata: ['authoring', 'metadata'],
    screenRequirements: ['authoring', 'requirements'],
    theme: ['authoring', 'theme'],
    uiNode: ['authoring', 'node'],
  },
  theme: {
    dark: { harmony: 'monochromatic', primaryColor: '#312E81' },
    id: 'default',
    light: { harmony: 'monochromatic', primaryColor: '#4F46E5' },
    name: 'Default',
  },
  uiNode: { id: 'title', props: { text: 'Welcome' }, type: 'Text' },
} as const satisfies CreateAnkhAuthoringConfigurationInput;

test('forwards ZORA arrangements to existing Structure surfaces without changing bindings', () => {
  const baseline = createAnkhAuthoringConfiguration(INPUT);
  const arranged = createAnkhAuthoringConfiguration({
    ...INPUT,
    structurePresentationVariants: {
      metadata: { '': 'collection', name: 'compact', title: 'property-value' },
      requirements: { '': 'property-source' },
      theme: { '': 'section' },
      themeColors: { '': 'collection' },
    },
  });

  expect(nodeById(baseline.screens['screen-detail'], 'ankh-screen-metadata')?.type).toBe('View');
  expect(nodeById(arranged.screens['screen-detail'], 'ankh-screen-metadata')?.type).toBe('Grid');
  expect(nodeById(baseline.screens['screen-detail'], 'ankh-screen-metadata/name')?.props).toEqual({
    direction: 'column',
    gap: 'xs',
  });
  expect(nodeById(arranged.screens['screen-detail'], 'ankh-screen-metadata/name')?.props).toEqual({
    align: { md: 'flex-start' },
    direction: { base: 'column', md: 'row' },
    gap: 'xs',
  });
  expect(nodeById(arranged.screens['screen-detail'], 'ankh-screen-metadata/title')?.props).toEqual({
    align: { md: 'flex-start' },
    direction: { base: 'column', md: 'row' },
    gap: 's',
  });
  expect(nodeById(baseline.screens.theme, 'ankh-theme-config:content')).toBeUndefined();
  expect(nodeById(arranged.screens.theme, 'ankh-theme-config:content')?.type).toBe('View');
  expect(nodeById(arranged.screens['theme-colors'], 'ankh-authoring-theme-light')?.type).toBe(
    'Grid',
  );
  expect(
    nodeById(baseline.screens['screen-detail'], 'ankh-screen-requirements:content'),
  ).toBeUndefined();
  expect(
    nodeById(arranged.screens['screen-detail'], 'ankh-screen-requirements:content')?.type,
  ).toBe('View');
  expect(arranged.dataBindings).toEqual(baseline.dataBindings);
  expect(arranged.manifestMutationCapabilities).toEqual(baseline.manifestMutationCapabilities);
  expect(arranged.routes).toEqual(baseline.routes);
});

test('preserves defaults and owner read-only hints when a variant is supplied', () => {
  const baseline = createAnkhAuthoringConfiguration(INPUT);
  const empty = createAnkhAuthoringConfiguration({ ...INPUT, structurePresentationVariants: {} });
  const arranged = createAnkhAuthoringConfiguration({
    ...INPUT,
    mutationCapabilities: { screenMetadata: 'templates.manifest.screen.upsert' },
    mutationContext: {
      input: {
        projectId: { kind: 'literal', value: 'project-1' },
        revisionId: { kind: 'literal', value: 'revision-1' },
      },
    },
    structurePresentationVariants: {
      metadata: { id: 'property-value' },
      uiNode: { props: 'section', 'props/text': 'compact' },
    },
  });

  expect(empty).toEqual(baseline);
  expect(arranged.dataBindings['ankh-screen-metadata/id:control']?.events).toBeUndefined();
  expect(arranged.dataBindings['ankh-screen-metadata/name:control']?.events).toBeDefined();
  expect(arranged.dataBindings['ankh-ui-node/props/text:control']?.events).toBeUndefined();
});

function nodeById(root: UiNode | undefined, id: string): UiNode | undefined {
  if (root?.id === id) return root;
  return root?.children?.map((child) => nodeById(child, id)).find((child) => child !== undefined);
}
