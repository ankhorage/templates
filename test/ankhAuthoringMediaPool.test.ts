import { expect, test } from 'bun:test';

import { resolveTemplate } from '../src';
import { createAnkhAuthoringConfiguration } from '../src/authoring';

const theme = {
  dark: { harmony: 'monochromatic' as const, primaryColor: '#312E81' },
  id: 'default',
  light: { harmony: 'monochromatic' as const, primaryColor: '#4F46E5' },
  name: 'Default',
};

test('projects the supplied manifest media registry into the read-only canonical media pool', () => {
  const authored = createAnkhAuthoringConfiguration({
    mediaManifest: mediaManifest(),
    statePaths: { theme: ['authoring', 'theme'] },
    theme,
  });

  expect(authored.routes.find(({ id }) => id === 'media')).toEqual({
    availability: 'manifest-ready',
    id: 'media',
    pathname: '/ankh/media',
  });
  expect(authored.ownerGaps.some(({ routeIds }) => routeIds.includes('media'))).toBe(false);
  expect(authored.screens.media).toMatchObject({ id: 'ankh-media', type: 'Screen' });
  expectMediaPoolPresentation(authored);
});

test('distinguishes an empty supplied media registry from unavailable owner data', () => {
  const base = resolveTemplate('games', 'grossmeister').createAppManifest();
  const authored = createAnkhAuthoringConfiguration({
    mediaManifest: { ...base, media: { assets: {} } },
    statePaths: { theme: ['authoring', 'theme'] },
    theme,
  });

  expect(authored.routes.find(({ id }) => id === 'media')?.availability).toBe('manifest-ready');
  expect(mediaPoolChild(authored, 'ankh-media-explorer')).toMatchObject({
    props: { emptyText: 'The manifest media registry is empty.', items: [] },
  });
  expect(mediaPoolChild(authored, 'ankh-media-inventory')).toMatchObject({
    props: { emptyTitle: 'No media assets', rows: [] },
  });
});

function expectMediaPoolPresentation(
  authored: ReturnType<typeof createAnkhAuthoringConfiguration>,
): void {
  expect(mediaPoolChild(authored, 'ankh-media-explorer')).toMatchObject({
    props: {
      items: [
        { id: 'brand', kind: 'image', name: 'Brand mark (brand)' },
        {
          id: 'hero',
          kind: 'image',
          name: 'Hero (hero)',
          thumbnailUri: 'https://example.com/hero.png',
          uri: 'https://example.com/hero.png',
        },
      ],
      readOnly: true,
      showMetadata: true,
    },
    type: 'MediaExplorer',
  });
  expect(mediaPoolChild(authored, 'ankh-media-inventory')).toMatchObject({
    props: {
      rows: [
        {
          id: 'brand',
          identity: 'Brand mark (brand)',
          kind: 'image',
          reference: 'mediaId: brand',
          source: 'Storage: brand-assets/brand.png',
          usages: 'Not referenced',
        },
        {
          id: 'hero',
          identity: 'Hero (hero)',
          kind: 'image',
          reference: 'mediaId: hero',
          source: 'URL: https://example.com/hero.png',
          usages: 'home:home-hero.source',
        },
      ],
    },
    type: 'DataTable',
  });
}

function mediaManifest() {
  const base = resolveTemplate('games', 'grossmeister').createAppManifest();
  return {
    ...base,
    media: {
      assets: {
        brand: {
          id: 'brand',
          kind: 'image' as const,
          name: 'Brand mark',
          source: { bucket: 'brand-assets', kind: 'storage' as const, path: 'brand.png' },
        },
        hero: {
          id: 'hero',
          kind: 'image' as const,
          name: 'Hero',
          source: { kind: 'url' as const, url: 'https://example.com/hero.png' },
        },
      },
    },
    screens: {
      ...base.screens,
      home: {
        id: 'home',
        name: 'Home',
        root: {
          children: [{ id: 'home-hero', props: { source: { mediaId: 'hero' } }, type: 'Image' }],
          id: 'home-root',
          type: 'Screen',
        },
      },
    },
  };
}

/*** Find one composed media-pool node by stable manifest identity. */
function mediaPoolChild(authored: ReturnType<typeof createAnkhAuthoringConfiguration>, id: string) {
  return authored.screens.media?.children?.find((child) => child.id === id);
}
