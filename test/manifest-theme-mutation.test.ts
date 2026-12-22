import { expect, test } from 'bun:test';

import { parseAppManifest } from '@ankhorage/contracts';

import { applyManifestThemeMutation, resolveTemplate } from '../src/index.js';

const createManifest = () => resolveTemplate('food_drink', 'nutriflow').createAppManifest();

function theme(manifest: ReturnType<typeof createManifest>) {
  const [resolvedTheme] = Object.values(manifest.themes);
  if (resolvedTheme === undefined) throw new Error('Fixture theme is missing.');
  return resolvedTheme;
}

test('applies the published ZORA Structure payload without mutating the original manifest', () => {
  const original = createManifest();
  const {
    metadata: { themeId },
  } = original;
  const originalTheme = theme(original);

  const result = applyManifestThemeMutation(original, {
    themeId,
    mutation: { kind: 'set', path: ['light', 'primaryColor'], value: '#336699' },
  });

  expect(result.status).toBe('updated');
  if (result.status !== 'updated') return;
  expect(theme(result.manifest).light.primaryColor).toBe('#336699');
  expect(theme(result.manifest).id).toBe(themeId);
  expect(theme(result.manifest).dark).toEqual(originalTheme.dark);
  expect(theme(result.manifest).tokens).toEqual(originalTheme.tokens);
  expect(theme(original).light.primaryColor).toBe(originalTheme.light.primaryColor);
  expect(parseAppManifest(result.manifest).ok).toBe(true);
});

test('retains optional inheritance and recipe values while adding a token section', () => {
  const original = createManifest();
  const {
    metadata: { themeId },
  } = original;
  const originalTheme = theme(original);
  const { tokens: _tokens, ...themeWithoutTokens } = originalTheme;
  const withoutTokens = {
    ...original,
    themes: { ...original.themes, [themeId]: themeWithoutTokens },
  };

  const result = applyManifestThemeMutation(withoutTokens, {
    themeId,
    mutation: { kind: 'set', path: ['tokens', 'spacing'], value: { medium: 16 } },
  });

  expect(result.status).toBe('updated');
  if (result.status !== 'updated') return;
  expect(theme(result.manifest).tokens?.spacing).toEqual({ medium: 16 });
  expect(theme(result.manifest).recipes).toEqual(originalTheme.recipes);
  expect(Object.hasOwn(theme(withoutTokens), 'tokens')).toBe(false);
});

test.each([
  [{ kind: 'set', path: ['id'], value: 'other' }, 'identity-changing-mutation'],
  [{ kind: 'set', path: ['recipes', 'components'], value: {} }, 'out-of-scope-mutation'],
  [
    { kind: 'set', path: ['light', 'harmony'], value: 'unsupported' },
    'structure-mutation-rejected',
  ],
] as const)(
  'rejects unsupported mutations without changing the original manifest',
  (mutation, code) => {
    const original = createManifest();
    const {
      metadata: { themeId },
    } = original;

    const result = applyManifestThemeMutation(original, { mutation, themeId });

    expect(result).toMatchObject({ status: 'rejected', diagnostics: [{ code }] });
    expect(theme(original).id).toBe(themeId);
  },
);

test('rejects a missing theme without modifying the manifest', () => {
  const original = createManifest();

  const result = applyManifestThemeMutation(original, {
    themeId: 'missing',
    mutation: { kind: 'set', path: ['name'], value: 'Different' },
  });

  expect(result).toMatchObject({ status: 'rejected', diagnostics: [{ code: 'missing-theme' }] });
  expect(theme(original).name).toBe('NutriFlow');
});
