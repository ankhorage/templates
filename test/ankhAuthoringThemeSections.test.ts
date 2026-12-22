import { expect, test } from 'bun:test';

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
    authored.dataBindings['ankh-authoring-theme-light/primaryColor:control']?.props?.value,
  ).toEqual({
    value: {
      kind: 'state',
      path: { kind: 'literal', value: ['authoring', 'theme', 'light', 'primaryColor'] },
    },
  });
  expect(
    authored.dataBindings['ankh-authoring-theme-tokens-spacing/medium:control']?.props?.value,
  ).toMatchObject({
    value: {
      value: {
        kind: 'state',
        path: { kind: 'literal', value: ['authoring', 'theme', 'tokens', 'spacing', 'medium'] },
      },
    },
  });
  expect(
    authored.dataBindings['ankh-authoring-theme-light/primaryColor:control']?.events,
  ).toBeUndefined();
}

function expectUnavailableRecipeRoutes(authored: ReturnType<typeof configuration>): void {
  expect(authored.routes.find(({ id }) => id === 'theme-component')?.availability).toBe(
    'unavailable',
  );
  expect(authored.routes.find(({ id }) => id === 'theme-pattern')?.availability).toBe(
    'unavailable',
  );
}
