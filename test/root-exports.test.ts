import { expect, test } from 'bun:test';

import { TONE_PAIR_CATALOG } from '@ankhorage/color-theory';

import {
  APP_CATEGORIES,
  CATEGORY_PRESET_RECONCILIATION,
  CATEGORY_PRESETS,
  compileCategoryDesign,
  composeCategoryAppManifest,
  createTemplateArtifact,
  listTemplates,
  materializeTemplateRevision,
  resolveCategoryDesignPreset,
  resolveTemplate,
  searchTemplates,
  validateTemplateManifest,
} from '../src/index';

const catalogEntries = (templates: ReturnType<typeof listTemplates>) =>
  templates.map(({ category, name, selector, slug, sourceRoot }) => ({
    category,
    name,
    selector,
    slug,
    sourceRoot,
  }));

const grossmeisterCatalogEntry = {
  category: 'games',
  name: 'GrossMeister',
  selector: 'games/grossmeister',
  slug: 'grossmeister',
  sourceRoot: 'src/templates/categories/games/grossmeister',
} as const;

const socialMediaManagerCatalogEntry = {
  category: 'social_community',
  name: 'Social Media Manager',
  selector: 'social_community/social-media-manager',
  slug: 'social-media-manager',
  sourceRoot: 'src/templates/categories/social-community/social-media-manager',
} as const;

test('exposes authoring and standalone template APIs', () => {
  expect(Object.keys(CATEGORY_PRESETS)).toHaveLength(APP_CATEGORIES.length);
  expect(CATEGORY_PRESET_RECONCILIATION).toHaveLength(APP_CATEGORIES.length);
  expect(TONE_PAIR_CATALOG).toHaveLength(70);
  expect(typeof compileCategoryDesign).toBe('function');
  expect(typeof composeCategoryAppManifest).toBe('function');
  expect(typeof resolveCategoryDesignPreset).toBe('function');
  expect(typeof createTemplateArtifact).toBe('function');
  expect(typeof materializeTemplateRevision).toBe('function');
  expect(typeof resolveTemplate).toBe('function');
  expect(typeof searchTemplates).toBe('function');
});

const expectedCatalogEntries: ReturnType<typeof catalogEntries> = [
  {
    category: 'books_reading',
    name: 'Reeda',
    selector: 'books_reading/reader',
    slug: 'reader',
    sourceRoot: 'src/templates/categories/books-reading/reader',
  },
  {
    category: 'business_productivity',
    name: 'Acquisition',
    selector: 'business_productivity/acquisition',
    slug: 'acquisition',
    sourceRoot: 'src/templates/categories/business-productivity/acquisition',
  },
  {
    category: 'business_productivity',
    name: 'Urban Water Monitor',
    selector: 'business_productivity/urban-water-monitor',
    slug: 'urban-water-monitor',
    sourceRoot: 'src/templates/categories/business-productivity/urban-water-monitor',
  },
  {
    category: 'education_learning',
    name: 'SharkPrey',
    selector: 'education_learning/sharkprey',
    slug: 'sharkprey',
    sourceRoot: 'src/templates/categories/education-learning/sharkprey',
  },
  {
    category: 'food_drink',
    name: 'NutriFlow',
    selector: 'food_drink/nutriflow',
    slug: 'nutriflow',
    sourceRoot: 'src/templates/categories/food-drink/nutriflow',
  },
  grossmeisterCatalogEntry,
  {
    category: 'lifestyle',
    name: 'Stillpath',
    selector: 'lifestyle/stillpath',
    slug: 'stillpath',
    sourceRoot: 'src/templates/categories/lifestyle/stillpath',
  },
  {
    category: 'social_community',
    name: 'Close',
    selector: 'social_community/chat',
    slug: 'chat',
    sourceRoot: 'src/templates/categories/social-community/chat',
  },
  {
    category: 'utilities_tools',
    name: 'Minimal Application',
    selector: 'utilities_tools/minimal-application',
    slug: 'minimal-application',
    sourceRoot: 'src/templates/categories/utilities-tools/minimal-application',
  },
];

test('discovers each portable template from the canonical directory tree', () => {
  expect(catalogEntries(listTemplates())).toEqual(
    expectedCatalogEntries.flatMap((entry) =>
      entry.category === 'utilities_tools' ? [socialMediaManagerCatalogEntry, entry] : [entry],
    ),
  );
});

test('discovers a manifest factory for every portable template', () => {
  expect(
    listTemplates().every((template) => typeof template.createAppManifest === 'function'),
  ).toBe(true);
});

test('searches published template metadata without changing catalog order', () => {
  expect(searchTemplates('  GROSSMEISTER  ')).toMatchObject([grossmeisterCatalogEntry]);
  expect(searchTemplates('education_learning')).toMatchObject([
    { category: 'education_learning', slug: 'sharkprey' },
  ]);
  expect(searchTemplates('urban-water')).toMatchObject([{ slug: 'urban-water-monitor' }]);
  expect(searchTemplates('social_community/chat')).toMatchObject([
    { name: 'Close', selector: 'social_community/chat' },
  ]);
  expect(searchTemplates('social')).toEqual(
    listTemplates().filter((template) => template.category === 'social_community'),
  );
  expect(searchTemplates('')).toEqual(listTemplates());
  expect(searchTemplates('not-a-published-template')).toEqual([]);
});

test('exports an isolated chat manifest with portable runtime media', () => {
  const artifact = createTemplateArtifact({ category: 'social_community', slug: 'chat' });
  expect(validateTemplateManifest(artifact.manifest, 'release')).toMatchObject({
    status: 'ready',
    diagnostics: [],
  });
  expect(artifact.assets.map((asset) => asset.targetPath)).toEqual([
    'assets/images/lake.png',
    'assets/images/svg/friends.svg',
    'assets/images/svg/chats.svg',
  ]);
  expect(
    artifact.assets.every(
      (asset) =>
        asset.sourcePath === `src/templates/categories/social-community/chat/${asset.targetPath}`,
    ),
  ).toBe(true);
  artifact.manifest.metadata.name = 'Changed by consumer';
  const fresh = resolveTemplate('social_community', 'chat').createAppManifest();
  expect(fresh.metadata.name).toBe('Close');
});

test('native splash artwork resolves through bundled template media', () => {
  for (const template of listTemplates()) {
    const artifact = createTemplateArtifact({ category: template.category, slug: template.slug });
    for (const mode of [artifact.manifest.splashScreen, artifact.manifest.splashScreen?.dark]) {
      const mediaId = mode?.image?.mediaId;
      if (mediaId === undefined) continue;
      const mediaAsset = Object.values(artifact.manifest.media?.assets ?? {}).find(
        (asset) => asset.id === mediaId,
      );
      expect(mediaAsset).toMatchObject({
        id: mediaId,
        kind: 'image',
        source: { kind: 'bundled' },
      });
      expect(artifact.assets.some((asset) => asset.mediaId === mediaId)).toBe(true);
    }
  }
});

test('every template declares its current owner-component release state', () => {
  for (const template of listTemplates()) {
    expect(validateTemplateManifest(template.createAppManifest(), 'release')).toMatchObject({
      status: 'ready',
      diagnostics: [],
    });
  }
});

test('every published template uses the environment-aware infrastructure contract', () => {
  for (const template of listTemplates()) {
    const { infra } = template.createAppManifest();
    const { local } = infra.environments;

    expect(local.deployment).toEqual({
      compute: { provider: 'local' },
      runtime: { provider: 'minikube' },
    });
    if (template.slug === 'acquisition' || template.slug === 'minimal-application') {
      expect(local.objectStorage).toBeUndefined();
      if (template.slug === 'acquisition') {
        expect(local.database).toMatchObject({ provider: 'neon', branch: { name: 'development' } });
      } else {
        expect(local.database).toBeUndefined();
      }
      expect(local.secretStore).toBeUndefined();
    } else {
      expect(local.objectStorage).toEqual({
        provider: 'supabase',
        buckets:
          template.slug === 'urban-water-monitor'
            ? { media: true, 'uwm-report-evidence': true }
            : { media: true },
      });
    }
    expect(Reflect.has(infra, 'storage')).toBe(false);
    expect(Reflect.has(local.deployment, 'target')).toBe(false);
    expect(Reflect.has(local.deployment, 'monitoring')).toBe(false);
  }

  expect(resolveTemplate('education_learning', 'sharkprey').createAppManifest().state).toEqual({
    provider: 'legend',
    persistence: false,
  });
});
