import { describe, expect, test } from 'bun:test';

import type { ThemeConfig } from '@ankhorage/contracts';
import { ZORA_THEME_RECIPE_META } from '@ankhorage/zora/metadata';
import { compileZoraTheme } from '@ankhorage/zora/theme';

import {
  applyManifestThemeMutation,
  createAnkhAuthoringConfiguration,
  listComponentRecipeDescriptors,
} from '../src/authoring';
import { resolveTemplate } from '../src/index.js';

import { ordinaryInvocation } from './fixtures/ordinaryInvocation.js';

const manifest = resolveTemplate('food_drink', 'nutriflow').createAppManifest();
const { themeId } = manifest.metadata;
const [baseTheme] = Object.values(manifest.themes);
if (baseTheme === undefined) throw new Error('Fixture theme is missing.');
const theme: ThemeConfig = {
  ...baseTheme,
  recipes: {
    components: { Button: { size: 'm' }, Card: { radius: 'm' } },
    patterns: { Hero: { compact: true } },
  },
};
const recipeManifest = { ...manifest, themes: { [themeId]: theme } };

function configure(componentRecipeName?: string, selectedTheme: ThemeConfig = theme) {
  return createAnkhAuthoringConfiguration({
    ...(componentRecipeName === undefined ? {} : { componentRecipeName }),
    mutationCapabilities: { theme: 'host.theme.mutate' },
    mutationContext: { input: {} },
    statePaths: { theme: ['authoring', 'theme'] },
    theme: selectedTheme,
  });
}

function apply(path: readonly string[], value?: unknown, target = recipeManifest) {
  return applyManifestThemeMutation(target, {
    mutation:
      value === undefined ? { kind: 'unset', path } : { kind: 'set', path, value: value as string },
    themeId,
  });
}

function emittedPaths(authored: ReturnType<typeof configure>, prefix: string): unknown[] {
  return Object.entries(authored.dataBindings)
    .filter(([id]) => id.startsWith(prefix))
    .flatMap(([, binding]) => Object.values(binding.events ?? {}).flat())
    .map(({ target }) => {
      const path = ordinaryInvocation(target)?.input?.path;
      const pathPrefix = ordinaryInvocation(target)?.input?.pathPrefix;
      if (path === undefined || pathPrefix === undefined) return undefined;
      if (!('value' in path) || !('value' in pathPrefix)) return undefined;
      return [pathPrefix.value, path.value];
    });
}

test('describes exactly the published component recipes and fields', () => {
  const published = Object.values(ZORA_THEME_RECIPE_META).filter(
    ({ kind }) => kind === 'component',
  );
  const descriptors = listComponentRecipeDescriptors();

  expect(descriptors.map(({ recipeName }) => recipeName)).toEqual(
    published.map(({ name }) => name),
  );
  expect(descriptors.map(({ structure }) => Object.keys(structure.fields))).toEqual(
    published.map(({ fields }) => Object.keys(fields)),
  );
  expect(descriptors.find(({ recipeName }) => recipeName === 'Card')?.readOnlyFields).toEqual([
    'padding',
    'radius',
  ]);
});

test('projects the selected recipe with owner-relative mutation paths', () => {
  const authored = configure('Button');

  expect(authored.routes.find(({ id }) => id === 'theme-component')?.availability).toBe(
    'manifest-ready',
  );
  expect(authored.routes.find(({ id }) => id === 'theme-pattern')?.availability).toBe(
    'unavailable',
  );
  expect(authored.screens['theme-component']).toBeDefined();
  expect(emittedPaths(authored, 'ankh-theme-component-Button/size')).toContainEqual([
    ['recipes', 'components', 'Button'],
    ['size'],
  ]);
});

test('offers inherited and authored token references for Card padding and radius', () => {
  const authoredTheme = { ...theme, tokens: { spacing: { hero: 64 }, radii: { pill: 24 } } };
  const card = listComponentRecipeDescriptors(authoredTheme).find(
    ({ recipeName }) => recipeName === 'Card',
  );
  const { surfaceTheme } = compileZoraTheme(authoredTheme).light;

  expect(card?.readOnlyFields).toEqual([]);
  expect(card?.structure.fields.padding?.value).toEqual({
    kind: 'enum',
    values: Object.keys(surfaceTheme.spacing),
  });
  expect(card?.structure.fields.radius?.value).toEqual({
    kind: 'enum',
    values: Object.keys(surfaceTheme.radii),
  });
  expect(Object.keys(surfaceTheme.spacing)).toContain('hero');
  expect(Object.keys(surfaceTheme.spacing)).toContain('m');
  expect(Object.keys(surfaceTheme.radii)).toContain('pill');
});

test('projects editable token fields and keeps an unset one optional', () => {
  const authored = configure('Card');
  const cardPath = ['recipes', 'components', 'Card'];

  expect(emittedPaths(authored, 'ankh-theme-component-Card/radius')).toContainEqual([
    cardPath,
    ['radius'],
  ]);
  expect(emittedPaths(authored, 'ankh-theme-component-Card/padding')).toContainEqual([
    cardPath,
    ['padding'],
  ]);
  expect(authored.ownerGaps.some(({ summary }) => summary.includes('read-only'))).toBe(false);
});

test.each([
  ['padding', 'hero'],
  ['radius', 'pill'],
] as const)('persists the %s token reference and unsets it again', (field, token) => {
  const authoredTheme = { ...baseTheme, tokens: { spacing: { hero: 64 }, radii: { pill: 24 } } };
  const path = ['recipes', 'components', 'Card', field];
  const set = apply(path, token, { ...manifest, themes: { [themeId]: authoredTheme } });
  if (set.status !== 'updated') throw new Error('Expected an update.');
  expect(Object.values(set.manifest.themes)).toEqual([
    { ...authoredTheme, recipes: { components: { Card: { [field]: token } } } },
  ]);

  const unset = apply(path, undefined, set.manifest);
  if (unset.status !== 'updated') throw new Error('Expected an update.');
  expect(Object.values(unset.manifest.themes)).toEqual([authoredTheme]);
});

test.each([
  [undefined, theme],
  ['Hero', theme],
  ['constructor', theme],
  ['Button', { ...theme, recipes: { components: { Button: { size: 'huge' } } } }],
  ['Card', { ...theme, recipes: { components: { Card: { padding: true } } } }],
] as const)('keeps the recipe route unavailable for %s', (recipeName, selectedTheme) => {
  const authored = configure(recipeName, selectedTheme);

  expect(authored.routes.find(({ id }) => id === 'theme-component')?.availability).toBe(
    'unavailable',
  );
  expect(authored.screens['theme-component']).toBeUndefined();
});

test('sets one override and preserves identity, other recipes and other sections', () => {
  const result = apply(['recipes', 'components', 'Button', 'variant'], 'ghost');

  if (result.status !== 'updated') throw new Error('Expected an update.');
  expect(Object.values(result.manifest.themes)).toContainEqual({
    ...theme,
    recipes: {
      components: { Button: { size: 'm', variant: 'ghost' }, Card: { radius: 'm' } },
      patterns: { Hero: { compact: true } },
    },
  });
});

test('removes emptied containers so the owner default applies again', () => {
  const result = apply(['recipes', 'components', 'Button', 'size'], undefined, {
    ...manifest,
    themes: { [themeId]: { ...baseTheme, recipes: { components: { Button: { size: 'm' } } } } },
  });

  if (result.status !== 'updated') throw new Error('Expected an update.');
  expect(Object.values(result.manifest.themes)).toEqual([baseTheme]);
});

test.each([
  [['recipes'], {}],
  [['recipes', 'patterns', 'Hero', 'compact'], false],
  [['recipes', 'components', 'Unknown', 'size'], 'm'],
  [['recipes', 'components', 'Button', 'unknown'], 'm'],
  [['recipes', 'components', 'Button', 'size'], 'huge'],
  [['recipes', 'components', 'Card', 'compact'], 'true'],
  [['recipes', 'components', 'Card', 'radius'], 'unknown'],
  [['recipes', 'components', 'Card', 'radius'], 24],
  [['recipes', 'components', 'Card', 'padding'], 16],
  [['recipes', 'components', 'Button', 'variant'], undefined],
] as const)('rejects the unsupported mutation %p', (path, value) => {
  expect(apply(path, value).status).toBe('rejected');
});

describe('a token override that the theme no longer offers', () => {
  const staleTheme: ThemeConfig = {
    ...baseTheme,
    recipes: { components: { Card: { compact: true, radius: 'pill' } } },
  };
  const staleManifest = { ...manifest, themes: { [themeId]: staleTheme } };
  const cardPath = ['recipes', 'components', 'Card'];
  const radiusPath = [...cardPath, 'radius'];
  const offered = Object.keys(compileZoraTheme(staleTheme).light.surfaceTheme.radii);
  const [replacement] = offered;
  if (replacement === undefined) throw new Error('Fixture theme offers no radius.');
  const card = (target: typeof staleManifest) =>
    Object.values(target.themes)[0]?.recipes?.components?.Card;

  test('keeps the recipe editable with replace and remove controls', () => {
    const authored = configure('Card', staleTheme);

    expect(authored.routes.find(({ id }) => id === 'theme-component')?.availability).toBe(
      'manifest-ready',
    );
    // One emitted event for the Select and one for the remove button.
    expect(
      emittedPaths(authored, 'ankh-theme-component-Card/radius').filter((entry) =>
        Bun.deepEquals(entry, [cardPath, ['radius']]),
      ),
    ).toHaveLength(2);
    expect(emittedPaths(authored, 'ankh-theme-component-Card/compact')).not.toEqual([]);

    const screen = JSON.stringify(authored.screens['theme-component']);
    expect(screen).toContain('is not a token of this theme');
    expect(screen).not.toContain('"value":"pill"');
    for (const option of offered) expect(screen).toContain(`"value":"${option}"`);
    expect(staleTheme.recipes?.components?.Card?.radius).toBe('pill');
  });

  test('is removed or replaced only when the author asks', () => {
    const other = apply([...cardPath, 'compact'], false, staleManifest);
    if (other.status !== 'updated') throw new Error('Expected an update.');
    expect(card(other.manifest)?.radius).toBe('pill');

    expect(apply(radiusPath, 'pill', staleManifest).status).toBe('rejected');

    const replaced = apply(radiusPath, replacement, staleManifest);
    if (replaced.status !== 'updated') throw new Error('Expected an update.');
    expect(card(replaced.manifest)).toEqual({ compact: true, radius: replacement });

    const removed = apply(radiusPath, undefined, staleManifest);
    if (removed.status !== 'updated') throw new Error('Expected an update.');
    expect(card(removed.manifest)).toEqual({ compact: true });
  });
});
