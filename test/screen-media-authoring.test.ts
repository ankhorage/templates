import { expect, test } from 'bun:test';

import type { AppManifest, MediaAsset, ScreenSpec } from '@ankhorage/contracts';

import {
  collectMediaAssetUsages,
  createMediaAssetId,
  createMediaAssetReference,
  createUrlMediaAsset,
  listMediaAssets,
  removeMediaAsset,
  removeScreen,
  resolveTemplate,
  updateScreenMetadata,
  updateScreenRequirements,
  upsertMediaAsset,
  upsertScreen,
} from '../src';

const hero: MediaAsset = {
  id: 'hero',
  name: 'Hero',
  kind: 'image',
  source: { kind: 'url', url: 'https://example.com/hero.png' },
};
const logo: MediaAsset = {
  id: 'logo',
  name: 'Atlas',
  kind: 'file',
  source: { kind: 'bundled', path: 'logo.svg' },
};

const homeScreen: ScreenSpec = {
  id: 'home',
  name: 'Home',
  title: 'Old title',
  description: 'Old description',
  root: {
    id: 'screen',
    type: 'Screen',
    children: [{ id: 'image', type: 'Image', props: { gallery: [{ mediaId: 'hero' }] } }],
    repeat: {
      source: { kind: 'literal', value: [] },
      empty: [{ id: 'empty-image', type: 'Image', props: { source: { mediaId: 'logo' } } }],
    },
  },
};

const manifest = (): AppManifest => {
  const base = resolveTemplate('games', 'grossmeister').createAppManifest();
  return {
    ...base,
    screens: { ...base.screens, home: homeScreen },
    media: { assets: { hero, logo } },
  };
};

test('updates screen metadata immutably and preserves identity and tree', () => {
  const authored = manifest();
  const result = updateScreenMetadata(authored, 'home', { id: 'home', name: 'Start' });

  expect(result.ok).toBe(true);
  expect(result.manifest.screens.home).toEqual({
    id: 'home',
    name: 'Start',
    root: homeScreen.root,
  });
  expect(authored.screens.home?.title).toBe('Old title');
});

test('rejects metadata updates for missing screens or mismatched identity', () => {
  const authored = manifest();

  expect(updateScreenMetadata(authored, 'missing', { id: 'missing', name: 'X' })).toEqual({
    ok: false,
    manifest: authored,
  });
  expect(updateScreenMetadata(authored, 'home', { id: 'other', name: 'X' }).ok).toBe(false);
  expect(updateScreenMetadata(authored, 'toString', { id: 'toString', name: 'X' }).ok).toBe(false);
});

test('upserts and removes screen registry entries without assigning a registry order', () => {
  const authored = manifest();
  const draft: ScreenSpec = {
    id: 'draft',
    name: 'Draft',
    root: { id: 'draft-root', type: 'Screen' },
  };
  const added = upsertScreen(authored, draft);
  const replaced = upsertScreen(added.manifest, { ...draft, name: 'Updated draft' });
  const removed = removeScreen(replaced.manifest, 'draft');

  expect(added.ok && added.manifest.screens.draft).toBe(draft);
  expect(replaced.ok && replaced.manifest.screens.draft?.name).toBe('Updated draft');
  expect(removed.ok && removed.manifest.screens.draft).toBeUndefined();
  expect(authored.screens.draft).toBeUndefined();
  expect(removeScreen(authored, 'missing')).toEqual({ ok: false, manifest: authored });
  expect(removeScreen(authored, 'toString')).toEqual({ ok: false, manifest: authored });
  const referenced: AppManifest = {
    ...authored,
    navigator: {
      ...authored.navigator,
      routes: [...authored.navigator.routes, { name: 'home', screenId: 'home' }],
    },
  };
  expect(removeScreen(referenced, 'home')).toEqual({ ok: false, manifest: referenced });
});

test('updates requirements and omits empty families', () => {
  const authored = manifest();
  const set = updateScreenRequirements(authored, 'home', {
    permissions: { camera: true },
    capabilities: {},
  });
  expect(set.ok).toBe(true);
  expect(set.manifest.screens.home?.requires).toEqual({ permissions: { camera: true } });

  const cleared = updateScreenRequirements(set.manifest, 'home', { permissions: {} });
  expect(cleared.manifest.screens.home && 'requires' in cleared.manifest.screens.home).toBe(false);
  expect(updateScreenRequirements(authored, 'missing', undefined).ok).toBe(false);
});

test('lists, creates ids, and builds URL media assets', () => {
  const authored = manifest();

  expect(listMediaAssets(authored).map((asset) => asset.id)).toEqual(['logo', 'hero']);
  expect(listMediaAssets(authored, ['image']).map((asset) => asset.id)).toEqual(['hero']);
  expect(createMediaAssetReference('hero')).toEqual({ mediaId: 'hero' });
  expect(createMediaAssetId('Hero', authored.media?.assets)).toBe('hero-2');
  expect(createMediaAssetId('!!!')).toBe('media');
  expect(
    createUrlMediaAsset({ id: 'a', name: ' ', kind: 'image', url: 'https://example.com/a.png' }),
  ).toMatchObject({ ok: true, asset: { name: 'a', source: { kind: 'url' } } });
  expect(
    createUrlMediaAsset({ id: 'a', name: 'A', kind: 'image', url: 'https://u:p@example.com/a' }),
  ).toEqual({ ok: false, error: 'invalid-url' });
});

test('upserts media without mutating the input manifest', () => {
  const { media: _media, ...withoutMedia } = manifest();
  const authored = manifest();
  const next = upsertMediaAsset(authored, { ...hero, name: 'Renamed' });

  expect(next.media?.assets.hero?.name).toBe('Renamed');
  expect(authored.media?.assets.hero?.name).toBe('Hero');
  expect(upsertMediaAsset(withoutMedia, hero).media).toEqual({
    assets: { hero },
  });
});

test('collects usages in nested properties and repeat empty states', () => {
  const authored = manifest();

  expect(collectMediaAssetUsages(authored, 'hero')).toEqual([
    { kind: 'node', screenId: 'home', nodeId: 'image', propertyPath: 'gallery[0]' },
  ]);
  expect(collectMediaAssetUsages(authored, 'logo')).toEqual([
    { kind: 'node', screenId: 'home', nodeId: 'empty-image', propertyPath: 'source' },
  ]);
});

test('rejects removal of referenced or missing media and removes unused media', () => {
  const authored = manifest();

  expect(removeMediaAsset(authored, 'hero')).toMatchObject({ ok: false, reason: 'in-use' });
  expect(removeMediaAsset(authored, 'logo')).toMatchObject({ ok: false, reason: 'in-use' });
  expect(removeMediaAsset(authored, 'nope')).toEqual({
    ok: false,
    reason: 'not-found',
    usages: [],
  });

  const unused = upsertMediaAsset(authored, { ...hero, id: 'spare', name: 'Spare' });
  const removed = removeMediaAsset(unused, 'spare');
  expect(removed.ok && Object.keys(removed.manifest.media?.assets ?? {})).toEqual(['hero', 'logo']);

  const onlyUnused: AppManifest = { ...authored, media: { assets: { spare: hero } } };
  const last = removeMediaAsset(onlyUnused, 'spare');
  expect(last.ok && 'media' in last.manifest).toBe(false);
});

test('collects and protects splash-screen, navigator branding, and route icon references', () => {
  const base = manifest();
  const authored: AppManifest = {
    ...base,
    media: { assets: { hero, logo, splash: hero, brand: logo, icon: logo, darkSplash: hero } },
    splashScreen: { image: { mediaId: 'splash' }, dark: { image: { mediaId: 'darkSplash' } } },
    navigator: {
      type: 'tabs',
      routes: [{ name: 'home', icon: { source: { mediaId: 'icon' } } }],
      implementation: {
        kind: 'headless',
        appearance: { branding: { logo: { mediaId: 'brand' } } },
      },
    } as unknown as AppManifest['navigator'],
  };

  expect(collectMediaAssetUsages(authored, 'splash')).toEqual([
    { kind: 'splash-screen', path: 'splashScreen.image' },
  ]);
  expect(collectMediaAssetUsages(authored, 'darkSplash')).toEqual([
    { kind: 'splash-screen', path: 'splashScreen.dark.image' },
  ]);
  expect(collectMediaAssetUsages(authored, 'icon')).toEqual([
    { kind: 'navigator', path: 'navigator.routes[0].icon.source' },
  ]);
  expect(collectMediaAssetUsages(authored, 'brand')).toEqual([
    { kind: 'navigator', path: 'navigator.implementation.appearance.branding.logo' },
  ]);
  for (const mediaId of ['splash', 'darkSplash', 'icon', 'brand']) {
    expect(removeMediaAsset(authored, mediaId)).toMatchObject({ ok: false, reason: 'in-use' });
  }
});
