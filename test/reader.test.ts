import { readdirSync } from 'node:fs';

import type { UiNode } from '@ankhorage/contracts';
import { createNavigatorPlan } from '@ankhorage/navigator';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';
import { expect, mock, test } from 'bun:test';

import { resolveTemplate, validateTemplateManifest } from '../src/index';

await mock.module('react-native', () => ({
  StyleSheet: { create: <T>(styles: T) => styles },
  Text: () => null,
  View: () => null,
}));

const runtime = await import('@ankhorage/runtime');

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
  const libraryChildren = manifest.screens.library?.root.children ?? [];
  const explorer = libraryChildren.find(({ id }) => id === 'library-jungle-book');
  const filter = libraryChildren.find(({ id }) => id === 'library-filter');
  const homeRail = manifest.screens.home?.root.children?.find(
    ({ id }) => id === 'home-recommendations',
  );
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
  expect(filter?.type).toBe('ChipGroup');
  expect(filter?.props?.disabled).toBeUndefined();
  expect(Array.isArray(filter?.props?.items)).toBe(true);
  expect(homeRail).toMatchObject({
    type: 'ContentRail',
    props: { itemSize: 'regular' },
    children: [expect.objectContaining({ type: 'MediaCard' })],
  });
});

test('Reader resolves the library cover through the canonical runtime media reference', () => {
  const manifest = resolveTemplate('books_reading', 'reader').createAppManifest();
  const explorer = manifest.screens.library?.root.children?.find(
    ({ id }) => id === 'library-jungle-book',
  );
  const cover = manifest.media?.assets['the-jungle-book-cover'];
  const items: unknown = explorer?.props?.items;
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

function requiredNode(root: UiNode | undefined, id: string): UiNode {
  const found = root?.children?.find((child) => child.id === id);
  if (found === undefined) throw new Error(`Expected Reader node: ${id}`);
  return found;
}

test('Reader settings and filters persist through released Runtime state bindings', async () => {
  const manifest = resolveTemplate('books_reading', 'reader').createAppManifest();
  const { dataBindings } = manifest;
  const settings = manifest.screens.settings?.root;
  const library = manifest.screens.library?.root;
  const node = requiredNode;
  if (dataBindings === undefined) throw new Error('Reader requires component bindings.');
  const stateAdapter = runtime.createRuntimeMemoryStateAdapter();
  const executeCapability = runtime.composeRuntimeCapabilityExecutor({
    apiCapabilityExecutor: () => Promise.resolve({ diagnostics: [], ok: false as const }),
    stateAdapter,
  });
  const dispatch = (
    root: UiNode | undefined,
    id: string,
    eventName: string,
    type: string,
    payload: Record<string, unknown>,
  ) =>
    runtime.dispatchRuntimeComponentEvent({
      dataBindings,
      event: { payload, sourceNodeId: id, type },
      eventName,
      executeCapability,
      node: node(root, id),
    });
  const resolve = (root: UiNode | undefined, id: string) =>
    runtime.resolveRuntimeBindings({
      dataBindings,
      node: node(root, id),
      props: node(root, id).props ?? {},
      stateAdapter,
    }).props;

  expect(resolve(settings, 'settings-releases')).toMatchObject({ checked: false });
  await dispatch(settings, 'settings-releases', 'checkedChange', 'switch.checkedChange', {
    checked: true,
  });
  await dispatch(settings, 'settings-progress', 'valueChange', 'radioGroup.valueChange', {
    value: 'percent',
  });
  await dispatch(library, 'library-filter', 'valueChange', 'chipGroup.valueChange', {
    value: 'finished',
  });

  expect(resolve(settings, 'settings-releases')).toMatchObject({ checked: true });
  expect(resolve(settings, 'settings-progress')).toMatchObject({ value: 'percent' });
  expect(stateAdapter.get('reeda.library.filter')).toEqual({ ok: true, data: 'finished' });
  expect(node(settings, 'settings-delete').props?.disabled).toBe(true);
});
