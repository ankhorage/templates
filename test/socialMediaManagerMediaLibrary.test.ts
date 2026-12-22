import { expect, test } from 'bun:test';

import type { AppManifest, UiNode } from '@ankhorage/contracts';

import { resolveTemplate } from '../src/index';

/*** Find one manifest node by its stable authoring identity. */
function findNode(node: UiNode, id: string): UiNode | undefined {
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const match = findNode(child, id);
    if (match !== undefined) return match;
  }
  return undefined;
}

/*** Assert library controls use the released component and binding boundary. */
function expectLibraryBindings(manifest: AppManifest): void {
  expect(manifest.dataBindings?.['library-media-uploader']?.componentType).toBe('Uploader');
  expect(manifest.dataBindings?.['library-media-search']?.componentType).toBe('SearchInput');
  expect(manifest.dataBindings?.['library-filter-images']?.componentType).toBe('Chip');
  expect(manifest.dataBindings?.['library-filter-videos']?.componentType).toBe('Chip');
  expect(manifest.dataBindings?.['library-detail-preview']?.componentType).toBe('Image');
  expect(manifest.dataBindings?.['library-use-in-post']?.componentType).toBe('Button');
  expect(manifest.dataBindings?.['library-delete-media']?.componentType).toBe('Button');
  expectUploaderWorkflow(manifest);

  const bindings = JSON.stringify(manifest.dataBindings);
  expect(bindings).toContain('api.social-manager.projects.social.media.list');
  expect(bindings).toContain('api.social-manager.projects.social.media.read');
  expect(bindings).toContain('api.social-manager.projects.social.media.content');
  expect(bindings).toContain('api.social-manager.projects.social.media.upload');
  expect(bindings).toContain('api.social-manager.projects.social.media.remove');
  expect(bindings).toContain('draft.mediaId');
  expect(bindings).toContain('mediaId');
  expect(bindings).toContain('library.search');
  expect(bindings).toContain('"path":"name"');
  expect(bindings).toContain('thumbnailUri');
  expect(bindings).toContain('content.url');
  expect(bindings).not.toContain('0.mediaId');
  expect(bindings).not.toContain('library-detail-dimensions');
  expect(bindings).not.toContain('library-detail-duration');
}

/*** Assert uploader transport, reloading, and Runtime-owned feedback remain declarative. */
function expectUploaderWorkflow(manifest: AppManifest): void {
  expectUploaderTransport(manifest);
  expectUploaderFeedback(manifest);
}

/*** Assert that Uploader submits its native asset through the declared host upload operation. */
function expectUploaderTransport(manifest: AppManifest): void {
  const [upload, selectUploadedMedia, refresh] = requiredUploaderRequests(manifest);

  expect(upload).toMatchObject({
    target: {
      capability: 'api.social-manager.projects.social.media.upload',
      input: { body: { capability: 'uploader.uploadRequest', path: 'payload.asset' } },
    },
  });
  expect(selectUploadedMedia).toMatchObject({ target: { capability: 'state.set' } });
  expect(refresh).toMatchObject({
    target: { capability: 'api.social-manager.projects.social.media.list' },
  });
  expectMediaRefreshEnrichment(refresh?.target);
}

/*** Require the three ordered upload event actions that own transport, selection, and refresh. */
function requiredUploaderRequests(manifest: AppManifest) {
  const requests = manifest.dataBindings?.['library-media-uploader']?.events?.uploadRequest;
  if (requests === undefined) throw new Error('Missing media uploader requests.');
  return requests;
}

/*** Assert Runtime-owned Uploader feedback stays declarative. */
function expectUploaderFeedback(manifest: AppManifest): void {
  const uploader = manifest.dataBindings?.['library-media-uploader'];
  expect(uploader?.props).toMatchObject({
    errorText: { value: { capability: 'runtime.eventOperation', path: 'errorMessage' } },
    uploadState: {
      value: {
        kind: 'lookup',
        source: { capability: 'runtime.eventOperation', path: 'status' },
      },
    },
  });
}

/*** Assert that every media list refresh also resolves authenticated thumbnail content. */
function expectMediaRefreshEnrichment(invocation: unknown): void {
  expect(invocation).toMatchObject({
    capability: 'api.social-manager.projects.social.media.list',
    enrich: {
      path: '',
      item: {
        capability: 'api.social-manager.projects.social.media.content',
        input: { mediaId: { capability: 'runtime.repeat.item', path: 'mediaId' } },
        result: 'content',
      },
    },
  });
}

/*** Assert the approved responsive library structure and compact Uploader presentation. */
function expectResponsiveLibraryPresentation(root: UiNode): void {
  const workspace = findNode(root, 'library-workspace');
  const masterPane = workspace?.children?.find(({ id }) => id === 'library-master-pane');
  const detailPane = workspace?.children?.find(({ id }) => id === 'library-detail-pane');
  const compactSelection = masterPane?.children?.find(
    ({ id }) => id === 'library-compact-selection',
  );
  const uploader = masterPane?.children
    ?.find(({ id }) => id === 'library-heading')
    ?.children?.find(({ id }) => id === 'library-media-uploader');

  expect(workspace).toMatchObject({
    type: 'View',
    props: { direction: { base: 'column', lg: 'row' } },
    children: [
      expect.objectContaining({ id: 'library-master-pane' }),
      expect.objectContaining({ id: 'library-detail-pane' }),
    ],
  });
  expect(detailPane).toMatchObject({ props: { when: { base: false, lg: true } } });
  expect(compactSelection).toMatchObject({ props: { when: { base: true, lg: false } } });
  expect(uploader).toMatchObject({
    props: { accept: 'image/*,video/*', actionLabel: 'Upload media', presentation: 'button' },
  });
}

/*** Assert the initial host loader uses the same authenticated thumbnail enrichment as refreshes. */
function expectLibraryMediaLoader(manifest: AppManifest): void {
  expectMediaRefreshEnrichment(manifest.screens.library?.dataLoaders?.[0]);
}

test('Social Media Manager owns the responsive media library through released explorer and host bindings', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { library } = manifest.screens;
  if (library === undefined) throw new Error('Missing Social Media Manager media library screen.');

  const explorer = findNode(library.root, 'library-media-explorer');

  expect(library.root.children?.[1]?.props).toMatchObject({ scroll: false, width: 'wide' });
  expect(findNode(library.root, 'library-media-search')).toMatchObject({
    type: 'SearchInput',
    props: { clearable: true, placeholder: 'Search assets by exact name' },
  });
  expectResponsiveLibraryPresentation(library.root);
  expect(explorer).toMatchObject({
    type: 'MediaExplorer',
    props: { selectionMode: 'single', showMetadata: true, thumbnailAspectRatio: 16 / 9 },
  });
  const mediaListSchema = JSON.stringify(
    manifest.infra.apis?.['social-manager']?.endpoints.social?.operations[
      'projects.social.media.list'
    ]?.response?.schema,
  );
  expect(mediaListSchema).toContain('"required":["mediaId","name"');
  expect(mediaListSchema).toContain('"name":{"type":"string"}');
  expectLibraryMediaLoader(manifest);
  expectLibraryBindings(manifest);
});
