import { expect, test } from 'bun:test';

import type { BindingValue, UiNode } from '@ankhorage/contracts';
import {
  createRuntimeMemoryStateAdapter,
  resolveRuntimeBindingExpressionSync,
} from '@ankhorage/runtime';

import { resolveTemplate } from '../src/index';

const MEDIA = [
  {
    byteLength: 1_887_436,
    content: { url: 'blob:product-tip' },
    contentType: 'image/jpeg',
    kind: 'image',
    mediaId: 'media-1',
    name: 'product tip.jpg',
  },
  {
    byteLength: 9_000_000,
    content: { url: 'blob:waves' },
    contentType: 'video/mp4',
    kind: 'video',
    mediaId: 'media-2',
    name: 'waves.mp4',
  },
];

/*** Read the authored manifest under test. */
function manifest() {
  return resolveTemplate('social_community', 'social-media-manager').createAppManifest();
}

/*** Resolve one library prop binding against host results, session state and operation state. */
function resolveProp(
  componentId: string,
  prop: string,
  args: {
    library?: Record<string, BindingValue>;
    media?: typeof MEDIA;
    operation?: Record<string, BindingValue>;
  } = {},
): unknown {
  const binding = Object.values(manifest().dataBindings ?? {}).find(
    (entry) => entry.componentId === componentId,
  );
  const props = new Map(Object.entries(binding?.props ?? {}));
  const expression = props.get(prop)?.value;
  if (expression === undefined) throw new Error(`Missing binding ${componentId}.${prop}.`);
  return resolveRuntimeBindingExpressionSync(expression, {
    context: { runtime: { eventOperation: args.operation ?? { status: 'idle' } } },
    resultSlots:
      args.media === undefined ? {} : { 'social-manager.projects.social.media.list': args.media },
    stateAdapter: createRuntimeMemoryStateAdapter({
      initialState: { 'social-media-manager': { library: args.library ?? {} } },
    }),
  });
}

/*** List the names one grid presents for the given session state. */
function gridNames(library: Record<string, BindingValue>): unknown {
  const items = resolveProp('library-media-explorer', 'items', { library, media: MEDIA });
  return (items as { name: string }[]).map(({ name }) => name);
}

/*** Find one authored node by its stable manifest identity. */
function findNode(node: UiNode, id: string): UiNode | undefined {
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const match = findNode(child, id);
    if (match !== undefined) return match;
  }
  return undefined;
}

test('lists every asset before search is initialized and after it is cleared', () => {
  expect(gridNames({})).toEqual(['product tip.jpg', 'waves.mp4']);
  expect(gridNames({ search: '' })).toEqual(['product tip.jpg', 'waves.mp4']);
});

test('combines the exact file name search with the kind filter', () => {
  expect(gridNames({ search: 'product tip.jpg' })).toEqual(['product tip.jpg']);
  expect(gridNames({ kind: 'video' })).toEqual(['waves.mp4']);
  expect(gridNames({ kind: 'video', search: 'product tip.jpg' })).toEqual([]);
});

test('counts kind filters only from the loaded listing', () => {
  expect(resolveProp('library-kind-filter', 'items')).toEqual([
    { value: 'all', label: 'All' },
    { value: 'image', label: 'Images' },
    { value: 'video', label: 'Videos' },
  ]);
  expect(resolveProp('library-kind-filter', 'items', { media: MEDIA })).toEqual([
    { value: 'all', label: 'All (2)' },
    { value: 'image', label: 'Images (1)' },
    { value: 'video', label: 'Videos (1)' },
  ]);
});

test('shows details and actions only while a listed asset is selected', () => {
  const selected = { library: { selectedMediaId: 'media-1' }, media: MEDIA };
  const removed = { library: { selectedMediaId: 'media-gone' }, media: MEDIA };

  for (const args of [{ media: MEDIA }, removed]) {
    expect(resolveProp('library-detail-content', 'when', args)).toBe(false);
    expect(resolveProp('library-compact-content', 'when', args)).toBe(false);
    expect(resolveProp('library-detail-empty', 'when', args)).toBe(true);
  }
  expect(resolveProp('library-detail-content', 'when', selected)).toBe(true);
  expect(resolveProp('library-detail-empty', 'when', selected)).toBe(false);
  expect(resolveProp('library-detail-selection', 'items', selected)).toEqual([
    {
      id: 'media-1',
      kind: 'image',
      name: 'product tip.jpg',
      sizeBytes: 1_887_436,
      thumbnailUri: 'blob:product-tip',
    },
  ]);

  const root = manifest().screens.library?.root ?? { id: '', type: '' };
  for (const [region, actionId] of [
    ['library-detail-content', 'library-use-in-post'],
    ['library-detail-content', 'library-delete-media'],
    ['library-compact-content', 'library-compact-use-in-post'],
    ['library-compact-content', 'library-compact-delete-media'],
  ] as const) {
    expect(findNode(findNode(root, region) ?? root, actionId)).toBeDefined();
  }
});

test('scopes upload busy, success and failure to the library uploader', () => {
  const own = (status: string) => ({
    operation: { errorMessage: 'Upload failed.', nodeId: 'library-media-uploader', status },
  });
  const other = { operation: { errorMessage: 'Nope.', nodeId: 'other', status: 'error' } };

  expect(resolveProp('library-media-uploader', 'uploadState', own('loading'))).toBe('uploading');
  expect(resolveProp('library-media-uploader', 'uploadState', other)).toBe('idle');
  expect(resolveProp('library-media-uploader', 'errorText', own('error'))).toBe('Upload failed.');
  expect(resolveProp('library-media-uploader', 'errorText', own('success'))).toBeUndefined();
  expect(resolveProp('library-media-uploader', 'errorText', other)).toBeUndefined();
  expect(resolveProp('library-upload-success', 'when', own('success'))).toBe(true);
  expect(resolveProp('library-upload-success', 'when', own('error'))).toBe(false);
  expect(resolveProp('library-upload-success', 'when', other)).toBe(false);
});

test('uploads like the composer, refreshes only a stored result and leaves drafts alone', () => {
  const bindings = manifest().dataBindings;
  const library = bindings?.['library-media-uploader']?.events?.uploadRequest;
  const composer = bindings?.['composer-media-uploader']?.events?.uploadRequest;

  expect(library?.[0]).toEqual(composer?.[0]);
  expect(library).toHaveLength(2);
  expect(library?.[1]).toMatchObject({
    target: { capability: 'api.social-manager.projects.social.media.list' },
    when: {
      operator: 'exists',
      source: { path: 'mediaId', result: 'social-manager.projects.social.media.upload' },
    },
  });
  expect(JSON.stringify(library)).not.toContain('draft.');
});
