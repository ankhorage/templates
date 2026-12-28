import { expect, test } from 'bun:test';

import type { UiNode } from '@ankhorage/contracts';

import { createAnkhAuthoringConfiguration } from '../src/authoring';

const configuration = () =>
  createAnkhAuthoringConfiguration({
    screenMetadata: { id: 'home', name: 'Home' },
    screenRequirements: {},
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
      tokens: {
        radii: { medium: 8 },
        shadows: { raised: 4 },
        spacing: { medium: 16 },
        typography: { sizes: { body: 16 }, weights: { regular: '400' } },
      },
    },
  });

test('projects supplied ThemeConfig sections with their exact state paths in read-only mode', () => {
  const authored = configuration();

  expectAvailableThemeSections(authored);
  expectThemeSectionBindings(authored);
  expectUnavailableRecipeRoutes(authored);
});

function expectAvailableThemeSections(authored: ReturnType<typeof configuration>): void {
  expect(
    authored.routes
      .filter(({ availability }) => availability === 'manifest-ready')
      .map(({ id }) => id),
  ).toEqual([
    'screen-detail',
    'theme',
    'theme-colors',
    'theme-typography',
    'theme-spacing',
    'theme-radii',
    'theme-shadows',
  ]);
  expect(Object.keys(authored.screens)).toEqual([
    'screen-detail',
    'theme',
    'theme-colors',
    'theme-typography',
    'theme-spacing',
    'theme-radii',
    'theme-shadows',
  ]);
}

function expectThemeSectionBindings(authored: ReturnType<typeof configuration>): void {
  expect(
    findNode(authored.screens['theme-colors'], 'ankh-authoring-theme-light/primaryColor:control'),
  ).toEqual({
    id: 'ankh-authoring-theme-light/primaryColor:control',
    type: 'Text',
    props: {},
  });
  expect(authored.dataBindings['ankh-authoring-theme-light/primaryColor:control']).toEqual({
    componentId: 'ankh-authoring-theme-light/primaryColor:control',
    componentType: 'Text',
    props: {
      text: {
        value: {
          kind: 'state',
          path: { kind: 'literal', value: ['authoring', 'theme', 'light', 'primaryColor'] },
        },
      },
    },
  });
  expect(
    findNode(
      authored.screens['theme-spacing'],
      'ankh-authoring-theme-tokens-spacing/medium:control',
    ),
  ).toEqual({
    id: 'ankh-authoring-theme-tokens-spacing/medium:control',
    type: 'Text',
    props: {},
  });
  expect(authored.dataBindings['ankh-authoring-theme-tokens-spacing/medium:control']).toEqual({
    componentId: 'ankh-authoring-theme-tokens-spacing/medium:control',
    componentType: 'Text',
    props: {
      text: {
        value: {
          kind: 'transform',
          transforms: ['string'],
          value: {
            kind: 'state',
            path: { kind: 'literal', value: ['authoring', 'theme', 'tokens', 'spacing', 'medium'] },
          },
        },
      },
    },
  });
}

function findNode(root: UiNode | undefined, id: string): UiNode | undefined {
  if (root?.id === id) return root;
  return root?.children?.map((child) => findNode(child, id)).find((child) => child !== undefined);
}

function expectUnavailableRecipeRoutes(authored: ReturnType<typeof configuration>): void {
  expect(authored.routes.find(({ id }) => id === 'theme-component')?.availability).toBe(
    'unavailable',
  );
  expect(authored.routes.find(({ id }) => id === 'theme-pattern')?.availability).toBe(
    'unavailable',
  );
}
