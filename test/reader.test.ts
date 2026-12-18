import { readdirSync } from 'node:fs';

import { expect, mock, test } from 'bun:test';

import type { UiNode } from '@ankhorage/contracts';
import { createNavigatorPlan } from '@ankhorage/navigator';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

import { resolveTemplate, validateTemplateManifest } from '../src/index';

await mock.module('react-native', () => ({
  StyleSheet: { create: <T>(styles: T) => styles },
  Text: () => null,
  View: () => null,
}));

const runtime = await import('@ankhorage/runtime');

function findNode(node: UiNode | undefined, id: string): UiNode | undefined {
  if (node === undefined || node.id === id) return node;
  return (node.children ?? []).map((child) => findNode(child, id)).find((found) => found);
}

function requiredNode(root: UiNode | undefined, id: string): UiNode {
  const found = findNode(root, id);
  if (found === undefined) throw new Error(`Expected Reader node: ${id}`);
  return found;
}

function hasMediaReference(value: unknown, mediaId: string): boolean {
  if (typeof value !== 'object' || value === null || !('thumbnailUri' in value)) return false;
  const { thumbnailUri } = value as { readonly thumbnailUri: unknown };
  return (
    typeof thumbnailUri === 'object' &&
    thumbnailUri !== null &&
    'mediaId' in thumbnailUri &&
    thumbnailUri.mediaId === mediaId
  );
}

test('Reader is a complete books-reading template with the released ebook reader requirement', () => {
  const manifest = resolveTemplate('books_reading', 'reader').createAppManifest();

  expect(manifest.metadata).toMatchObject({ category: 'books_reading', slug: 'reader' });
  expect(Object.keys(manifest.screens)).toEqual([
    'home',
    'library',
    'discover',
    'profile',
    'book-details',
    'reader',
    'settings',
  ]);
  expect(manifest.screens.reader?.root.children?.[0]).toMatchObject({
    type: 'Reader',
    props: { source: { mediaId: 'the-jungle-book-epub' }, format: 'epub' },
  });
  expect(manifest.screens.reader?.requires).toEqual({ capabilities: { ebookReader: true } });
  expect(manifest.navigator.routes[0]?.navigator?.routes.map((route) => route.name)).toEqual([
    'home',
    'library',
    'discover',
    'profile',
  ]);
  expect(validateTemplateManifest(manifest, 'release').status).toBe('ready');
});

test('Reader composes released explorer, rail, and filter contracts without placeholder props', () => {
  const manifest = resolveTemplate('books_reading', 'reader').createAppManifest();
  const library = manifest.screens.library?.root;
  const explorer = requiredNode(library, 'library-jungle-book');
  const filter = requiredNode(library, 'library-filter');
  const homeRail = requiredNode(manifest.screens.home?.root, 'home-recommendations');
  const itemSchema = ZORA_COMPONENT_META.MediaExplorer?.props.items?.itemSchema;

  if (itemSchema === undefined) throw new Error('MediaExplorer item schema is unavailable.');
  expect(itemSchema.map(({ key }) => key)).toContain('kind');
  expect(itemSchema.map(({ key }) => key)).toContain('name');
  expect(explorer).toMatchObject({
    type: 'MediaExplorer',
    props: {
      items: [
        {
          id: 'the-jungle-book',
          kind: 'image',
          name: 'The Jungle Book',
          thumbnailUri: { mediaId: 'the-jungle-book-cover' },
        },
      ],
    },
  });
  expect(filter.type).toBe('ChipGroup');
  expect(filter.props?.disabled).toBeUndefined();
  expect(Array.isArray(filter.props?.items)).toBe(true);
  expect(homeRail).toMatchObject({
    type: 'ContentRail',
    props: { itemSize: 'regular' },
    children: [expect.objectContaining({ type: 'MediaCard' })],
  });
});

test('Reader keeps featured-book navigation and sample reading as sibling actions', () => {
  const manifest = resolveTemplate('books_reading', 'reader').createAppManifest();
  const featuredActions = requiredNode(manifest.screens.home?.root, 'home-featured-actions');
  const featuredBook = requiredNode(featuredActions, 'home-featured-book');
  const readSample = requiredNode(featuredActions, 'home-read-sample');

  expect(featuredActions).toMatchObject({
    type: 'View',
    children: [
      expect.objectContaining({ id: 'home-featured-book' }),
      expect.objectContaining({ id: 'home-read-sample' }),
    ],
  });
  expect(featuredBook.type).toBe('Card');
  expect(readSample.type).toBe('Button');
  expect(findNode(featuredBook, 'home-read-sample')).toBeUndefined();
  const bindings = manifest.dataBindings;
  if (bindings === undefined) throw new Error('Expected Reader component bindings.');
  const featuredBookBinding = bindings['home-featured-book'];
  const readSampleBinding = bindings['home-read-sample'];
  if (featuredBookBinding === undefined || readSampleBinding === undefined) {
    throw new Error('Expected featured-book and sample-reading bindings.');
  }
  const featuredBookTarget = featuredBookBinding.events?.press?.[0]?.target;
  const readSampleTarget = readSampleBinding.events?.press?.[0]?.target;
  if (featuredBookTarget === undefined || readSampleTarget === undefined) {
    throw new Error('Expected independent featured-book and sample-reading navigation targets.');
  }
  expect(featuredBookTarget).toMatchObject({
    input: { route: { kind: 'literal', value: '/book-details' } },
  });
  expect(readSampleTarget).toMatchObject({
    input: { route: { kind: 'literal', value: '/reader' } },
  });
});

test('Reader resolves the library cover through the canonical runtime media reference', () => {
  const manifest = resolveTemplate('books_reading', 'reader').createAppManifest();
  const explorer = requiredNode(manifest.screens.library?.root, 'library-jungle-book');
  const cover = manifest.media?.assets['the-jungle-book-cover'];
  const items: unknown = explorer.props?.items;
  const normalizedItems: readonly unknown[] = Array.isArray(items) ? items : [];
  const [item] = normalizedItems;

  if (cover?.source.kind !== 'bundled') throw new Error('Reader cover must be bundled media.');
  if (!hasMediaReference(item, cover.id)) {
    throw new Error('Library Explorer item must reference the registered cover media.');
  }

  expect(cover.source.path).toBe('assets/images/the-jungle-book.png');
});

test('Reader retains its seven original design references separate from runtime assets', () => {
  const screenReferences = readdirSync(
    'src/templates/categories/books-reading/reader/assets/screens',
    'utf8',
  ).sort();

  expect(screenReferences).toEqual([
    '01-home.png',
    '02-library.png',
    '03-reader-my-tigers.png',
    '04-profile.png',
    '05-settings.png',
    '06-discover.png',
    '07-book-details.png',
  ]);
});

test('Reader composes tabs through TabList and TabPanel children', () => {
  const manifest = resolveTemplate('books_reading', 'reader').createAppManifest();
  const bookTabs = manifest.screens['book-details']?.root.children?.find(
    ({ id }) => id === 'book-tabs',
  );

  expect(bookTabs).toMatchObject({
    type: 'Tabs',
    children: [
      expect.objectContaining({ type: 'TabList' }),
      expect.objectContaining({ type: 'TabPanel', props: { value: 'overview' } }),
      expect.objectContaining({ type: 'TabPanel', props: { value: 'reviews' } }),
      expect.objectContaining({ type: 'TabPanel', props: { value: 'details' } }),
    ],
  });
  expect(manifest.dataBindings?.['discover-recommendations']).toBeUndefined();
});

test('Reader uses a release-valid Navigator plan and does not claim an EPUB locator', () => {
  const manifest = resolveTemplate('books_reading', 'reader').createAppManifest();
  const reader = manifest.screens.reader?.root.children?.[0];

  expect(manifest.screens.reader?.requires?.capabilities).toEqual({ ebookReader: true });
  expect(reader).toMatchObject({ type: 'Reader', props: { format: 'epub' } });
  expect(reader?.props?.location).toBeUndefined();
  expect(reader?.props?.page).toBeUndefined();
  expect(reader?.props?.pageCount).toBeUndefined();
  expect(reader?.props?.progress).toBeUndefined();
  expect(manifest.dataBindings?.['reader-contents']).toBeUndefined();
  expect(manifest.dataBindings?.['reader-back']).toBeUndefined();
  expect(
    createNavigatorPlan(manifest.navigator, {
      platform: 'web',
      responsiveSize: 'compact',
      expoRouterVersion: '57.0.18',
    }).diagnostics.filter(({ severity }) => severity === 'error'),
  ).toEqual([]);
});

test('Reader declares the public-domain Project Gutenberg EPUB source', () => {
  const manifest = resolveTemplate('books_reading', 'reader').createAppManifest();
  const source = manifest.media?.assets['the-jungle-book-epub'];
  if (source?.source.kind !== 'url') throw new Error('Reader EPUB source must be a URL.');

  const url = new URL(source.source.url);

  expect(url).toMatchObject({
    protocol: 'https:',
    hostname: 'www.gutenberg.org',
    pathname: '/ebooks/236.epub3.images',
  });
});

function createReaderRuntime() {
  const manifest = resolveTemplate('books_reading', 'reader').createAppManifest();
  const { dataBindings } = manifest;
  if (dataBindings === undefined) throw new Error('Reader requires component bindings.');
  const screens = new Map(Object.entries(manifest.screens));
  const screenRoot = (screen: string) => screens.get(screen)?.root;
  const stateAdapter = runtime.createRuntimeMemoryStateAdapter();
  const executeCapability = runtime.composeRuntimeCapabilityExecutor({
    apiCapabilityExecutor: () => Promise.resolve({ diagnostics: [], ok: false as const }),
    stateAdapter,
  });
  const type = (
    screen: string,
    id: string,
    eventType: `${string}.${string}`,
    payload: Record<string, unknown>,
  ) =>
    runtime.dispatchRuntimeComponentEvent({
      dataBindings,
      event: { payload, sourceNodeId: id, type: eventType },
      eventName: eventType.slice(eventType.indexOf('.') + 1),
      executeCapability,
      node: requiredNode(screenRoot(screen), id),
    });
  /** Count the books a repeated Reader node currently renders from the sample catalogue. */
  const matches = (screen: string, id: string): number => {
    const { repeat } = requiredNode(screenRoot(screen), id);
    if (repeat === undefined) throw new Error(`Expected repeated Reader node: ${id}`);
    const items = runtime.resolveRuntimeBindingExpressionSync(repeat.source, {
      dataBindings,
      stateAdapter,
    });
    return Array.isArray(items) ? items.length : -1;
  };
  return { manifest, matches, type };
}

test('Reader search and filters change which sample-catalogue books render', async () => {
  const { matches, type } = createReaderRuntime();
  const search = (screen: string, id: string, value: string) =>
    type(screen, id, 'searchInput.valueChange', { value });
  const choose = (screen: string, id: string, value: string) =>
    type(screen, id, 'chipGroup.valueChange', { value });

  expect(matches('home', 'home-recommendations')).toBe(1);
  expect(matches('home', 'home-featured-list')).toBe(1);
  await search('home', 'home-search', '  KIPLING ');
  expect(matches('home', 'home-recommendations')).toBe(1);
  await search('home', 'home-search', 'jungle');
  expect(matches('home', 'home-featured-list')).toBe(1);
  await search('home', 'home-search', 'moby');
  expect(matches('home', 'home-recommendations')).toBe(0);
  expect(matches('home', 'home-featured-list')).toBe(0);
  await search('home', 'home-search', '');
  expect(matches('home', 'home-recommendations')).toBe(1);

  await search('discover', 'discover-search', 'fiction');
  expect(matches('discover', 'discover-recommendations')).toBe(1);
  await search('discover', 'discover-search', 'zzz');
  expect(matches('discover', 'discover-recommendations')).toBe(0);
  await search('discover', 'discover-search', '');
  await choose('discover', 'discover-filters', 'fiction');
  expect(matches('discover', 'discover-release-list')).toBe(1);
  await choose('discover', 'discover-filters', 'mystery');
  expect(matches('discover', 'discover-release-list')).toBe(0);
  expect(matches('discover', 'discover-recommendations')).toBe(0);
  await choose('discover', 'discover-filters', 'for-you');
  expect(matches('discover', 'discover-release-list')).toBe(1);

  await choose('library', 'library-filter', 'reading');
  expect(matches('library', 'library-books')).toBe(1);
  await choose('library', 'library-filter', 'finished');
  expect(matches('library', 'library-books')).toBe(0);
  await choose('library', 'library-filter', 'all');
  expect(matches('library', 'library-books')).toBe(1);
});

test('Reader keeps settings without a released effect disabled and unbound', () => {
  const { manifest } = createReaderRuntime();
  const settings = manifest.screens.settings?.root;

  for (const id of [
    'settings-awake',
    'settings-progress',
    'settings-download',
    'settings-reminders',
    'settings-releases',
    'settings-delete',
  ]) {
    expect(requiredNode(settings, id).props?.disabled).toBe(true);
    expect(Object.keys(manifest.dataBindings ?? {})).not.toContain(id);
  }
});
