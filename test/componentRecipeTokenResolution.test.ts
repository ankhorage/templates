import { describe, expect, test } from 'bun:test';

import type { ThemeConfig } from '@ankhorage/contracts';
import { compileZoraTheme } from '@ankhorage/zora/theme';

import {
  applyManifestThemeMutation,
  createAnkhAuthoringConfiguration,
  listComponentRecipeDescriptors,
} from '../src/authoring';
import { resolveTemplate } from '../src/index.js';

const manifest = resolveTemplate('food_drink', 'nutriflow').createAppManifest();
const { themeId } = manifest.metadata;
const cardPath = ['recipes', 'components', 'Card'];

/** The authoring fixtures that worked before token editing, plus the other reported primary. */
const fixtures = [
  ['#ffffff', '#000000'],
  ['#000000', '#000000'],
  ['#ffff00', '#ffff00'],
] as const;

function themeFor(light: string, dark: string): ThemeConfig {
  return {
    id: themeId,
    name: 'Themed',
    light: { harmony: 'analogous', primaryColor: light },
    dark: { harmony: 'analogous', primaryColor: dark },
    // `gone` is a reference this theme no longer declares.
    recipes: { components: { Button: { size: 'm' }, Card: { padding: 'page', radius: 'gone' } } },
    tokens: {
      radii: { card: 8 },
      shadows: { card: 4 },
      spacing: { page: 16 },
      typography: { sizes: { body: 16 } },
    },
  };
}

function configure(componentRecipeName: string, theme: ThemeConfig) {
  return createAnkhAuthoringConfiguration({
    componentRecipeName,
    mutationCapabilities: { theme: 'host.theme.mutate' },
    mutationContext: { input: {} },
    statePaths: { theme: ['authoring', 'theme'] },
    theme,
  });
}

function apply(theme: ThemeConfig, path: readonly string[], value?: boolean | string) {
  return applyManifestThemeMutation(
    { ...manifest, themes: { [themeId]: theme } },
    {
      mutation: value === undefined ? { kind: 'unset', path } : { kind: 'set', path, value },
      themeId,
    },
  );
}

function expectReadOnlyTokenFields(theme: ThemeConfig) {
  const descriptors = listComponentRecipeDescriptors(theme);
  const card = descriptors.find(({ recipeName }) => recipeName === 'Card');

  expect(card?.readOnlyFields).toEqual(['padding', 'radius']);
  expect(card?.structure.fields.padding?.value).toEqual({ kind: 'scalar', type: 'string' });
  expect(card?.structure.fields.radius?.value).toEqual({ kind: 'scalar', type: 'string' });
  expect(card?.tokenDiagnostic).toContain('satisfies the required contrast');
  expect(
    descriptors.filter(({ recipeName }) => recipeName !== 'Card').flatMap((d) => d.readOnlyFields),
  ).toEqual([]);
}

function expectBoundReadOnlyControls(theme: ThemeConfig) {
  const authored = configure('Card', theme);
  const screen = JSON.stringify(authored.screens['theme-component']);
  const bindings = JSON.stringify(authored.dataBindings);

  expect(screen).toContain('satisfies the required contrast');
  for (const field of ['padding', 'radius']) {
    expect(screen).toContain(`"id":"ankh-theme-component-Card/${field}:control"`);
    expect(bindings).toContain(
      JSON.stringify(['authoring', 'theme', 'recipes', 'components', 'Card', field]),
    );
  }
}

function expectRecipes(
  theme: ThemeConfig,
  path: readonly string[],
  value: boolean | string | undefined,
  components: NonNullable<NonNullable<ThemeConfig['recipes']>['components']>,
) {
  const result = apply(theme, path, value);
  if (result.status !== 'updated') throw new Error('Expected an update.');

  expect(Object.values(result.manifest.themes)).toEqual([{ ...theme, recipes: { components } }]);
}

describe.each(fixtures)('a theme ZORA cannot compile (%s / %s)', (light, dark) => {
  const theme = themeFor(light, dark);
  const card = { padding: 'page', radius: 'gone' };

  test('still fails ZORA compilation', () => {
    expect(() => compileZoraTheme(theme)).toThrow('satisfies the required contrast');
  });

  test('marks only the token fields read-only and offers no token options', () => {
    expectReadOnlyTokenFields(theme);
  });

  test.each(['Button', 'Card'])('projects the %s recipe and reports why', (recipeName) => {
    const authored = configure(recipeName, theme);

    expect(authored.routes.find(({ id }) => id === 'theme-component')?.availability).toBe(
      'manifest-ready',
    );
    expect(authored.screens['theme-component']).toBeDefined();
    expect(
      authored.ownerGaps.some(({ summary }) => summary.includes('satisfies the required contrast')),
    ).toBe(recipeName === 'Card');
  });

  test('binds read-only controls to the existing references and reports why', () => {
    expectBoundReadOnlyControls(theme);
  });

  test('sets and unsets non-token fields while keeping everything else', () => {
    const buttonSize = ['recipes', 'components', 'Button', 'size'];

    expectRecipes(theme, buttonSize, 'l', { Button: { size: 'l' }, Card: card });
    expectRecipes(theme, buttonSize, undefined, { Card: card });
    expectRecipes(theme, [...cardPath, 'compact'], true, {
      Button: { size: 'm' },
      Card: { ...card, compact: true },
    });
  });

  test.each([
    ['padding', 'm'],
    ['padding', undefined],
    ['radius', 'card'],
    ['radius', undefined],
  ] as const)('rejects the unavailable Card %s operation with %p', (field, value) => {
    expect(apply(theme, [...cardPath, field], value).status).toBe('rejected');
  });
});
