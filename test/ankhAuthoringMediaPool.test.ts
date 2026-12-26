import { expect, test } from 'bun:test';

import { isRecord } from '@ankhorage/utility/object';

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
  expect(authored.ownerGaps.find(({ routeIds }) => routeIds.includes('media'))).toEqual({
    routeIds: ['media'],
    summary:
      'A published storage/import capability is required before device uploads or stored files can be changed from the media pool.',
  });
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

test('keeps every canonical asset in the inventory when MediaExplorer filters its kinds', () => {
  const base = resolveTemplate('games', 'grossmeister').createAppManifest();
  const authored = createAnkhAuthoringConfiguration({
    mediaManifest: {
      ...base,
      media: {
        assets: {
          contract: {
            id: 'contract',
            kind: 'file',
            name: 'Contract',
            source: { kind: 'url', url: 'https://example.com/contract.pdf' },
          },
        },
      },
    },
    statePaths: { theme: ['authoring', 'theme'] },
    theme,
  });

  expect(mediaPoolChild(authored, 'ankh-media-explorer')).toMatchObject({
    props: {
      emptyText:
        'No image, video, or audio assets are available for Media Explorer. All canonical assets remain listed in the inventory.',
      items: [],
    },
  });
  expect(mediaPoolChild(authored, 'ankh-media-inventory')).toMatchObject({
    props: {
      rows: [
        {
          id: 'contract',
          source: 'URL: https://example.com/contract.pdf',
        },
      ],
    },
  });
});

test('previews stored media only through URIs the host resolved', () => {
  const manifest = mediaManifest();
  const preview = (mediaUris?: Record<string, string>) =>
    mediaExplorerItems(
      createAnkhAuthoringConfiguration({
        mediaManifest: manifest,
        ...(mediaUris === undefined ? {} : { mediaUris }),
        statePaths: { theme: ['authoring', 'theme'] },
        theme,
      }),
    );

  expect(preview({ brand: 'blob:host/brand', hero: 'blob:host/ignored' })).toMatchObject([
    { id: 'brand', thumbnailUri: 'blob:host/brand', uri: 'blob:host/brand' },
    { id: 'hero', uri: 'https://example.com/hero.png' },
  ]);
  expect(preview().find(({ id }) => id === 'brand')).not.toHaveProperty('uri');
  expect(manifest.media.assets.brand.source).toEqual({
    bucket: 'brand-assets',
    kind: 'storage',
    path: 'brand.png',
  });
});

test('does not project audio or video URLs as image thumbnails', () => {
  const base = resolveTemplate('games', 'grossmeister').createAppManifest();
  const authored = createAnkhAuthoringConfiguration({
    mediaManifest: {
      ...base,
      media: {
        assets: {
          audio: {
            id: 'audio',
            kind: 'audio',
            name: 'Interview',
            source: { kind: 'url', url: 'https://example.com/interview.mp3' },
          },
          video: {
            id: 'video',
            kind: 'video',
            name: 'Trailer',
            source: { kind: 'url', url: 'https://example.com/trailer.mp4' },
          },
        },
      },
    },
    statePaths: { theme: ['authoring', 'theme'] },
    theme,
  });

  expect(mediaPoolChild(authored, 'ankh-media-explorer')).toMatchObject({
    props: {
      items: [
        { id: 'audio', kind: 'audio', uri: 'https://example.com/interview.mp3' },
        { id: 'video', kind: 'video', uri: 'https://example.com/trailer.mp4' },
      ],
    },
  });
  expect(mediaExplorerItems(authored).some((item) => 'thumbnailUri' in item)).toBe(false);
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

/*** Read the supplied explorer items without treating the inventory as an image-only view. */
function mediaExplorerItems(authored: ReturnType<typeof createAnkhAuthoringConfiguration>) {
  const props = mediaPoolChild(authored, 'ankh-media-explorer')?.props as unknown;
  if (!isRecord(props) || !Array.isArray(props.items))
    throw new Error('Media Explorer items are unavailable.');
  return props.items as readonly Record<string, unknown>[];
}
