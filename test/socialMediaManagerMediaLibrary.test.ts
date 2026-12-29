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
  expect(manifest.dataBindings?.['library-kind-filter']?.componentType).toBe('SegmentedControl');
  expect(manifest.dataBindings?.['library-detail-selection']?.componentType).toBe('MediaExplorer');
  expect(manifest.dataBindings?.['library-detail-metadata']?.componentType).toBe('DescriptionList');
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
  expect(libraryBindingsText(manifest)).not.toContain('0.mediaId');
  expect(bindings).not.toContain('library-detail-dimensions');
  expect(bindings).not.toContain('library-detail-duration');
}

/*** Inspect only the media-library controls when checking their indexing behavior. */
function libraryBindingsText(manifest: AppManifest): string {
  return JSON.stringify(
    Object.fromEntries(
      Object.entries(manifest.dataBindings ?? {}).filter(([id]) => id.startsWith('library-')),
    ),
  );
}

/*** Assert uploader transport, reloading, and Runtime-owned feedback remain declarative. */
function expectUploaderWorkflow(manifest: AppManifest): void {
  expectUploaderTransport(manifest);
  expectUploaderFeedback(manifest);
}

/*** Assert that Uploader submits its native asset through the declared host upload operation. */
function expectUploaderTransport(manifest: AppManifest): void {
  const [upload, refresh] = requiredUploaderRequests(manifest);

  expect(upload).toMatchObject({
    target: {
      capability: 'api.social-manager.projects.social.media.upload',
      input: { body: { capability: 'uploader.uploadRequest', path: 'payload.asset' } },
    },
  });
  expect(refresh).toMatchObject({
    target: { capability: 'api.social-manager.projects.social.media.list' },
  });
  expectMediaRefreshEnrichment(refresh?.target);
}

/*** Require the ordered upload event actions that own transport and refresh. */
function requiredUploaderRequests(manifest: AppManifest) {
  const requests = manifest.dataBindings?.['library-media-uploader']?.events?.uploadRequest;
  if (requests === undefined) throw new Error('Missing media uploader requests.');
  return requests;
}

/*** Assert Runtime-owned Uploader feedback stays declarative and scoped to this uploader. */
function expectUploaderFeedback(manifest: AppManifest): void {
  const uploader = manifest.dataBindings?.['library-media-uploader'];
  expect(uploader?.props?.errorText?.value).toMatchObject({
    kind: 'lookup',
    source: { capability: 'runtime.eventOperation', path: 'nodeId' },
  });
  expect(uploader?.props?.uploadState?.value).toMatchObject({
    kind: 'lookup',
    source: { capability: 'runtime.eventOperation', path: 'nodeId' },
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

  expect(workspace).toMatchObject({
    type: 'View',
    props: { direction: { base: 'column', lg: 'row' } },
  });
  expect(workspace?.children?.map(({ id }) => id)).toEqual([
    'library-master-pane',
    'library-detail-pane',
  ]);
  expect(findNode(root, 'library-detail-pane')).toMatchObject({
    props: { when: { base: false, lg: true } },
  });
  expect(findNode(root, 'library-compact-selection')).toMatchObject({
    props: { when: { base: true, lg: false } },
  });
  expect(findNode(root, 'library-filter-row')).toMatchObject({
    props: { direction: { base: 'column', lg: 'row' } },
  });
  expect(findNode(root, 'library-filter-row')?.children?.map(({ id }) => id)).toEqual([
    'library-kind-filter',
    'library-search-field',
  ]);
  expect(findNode(root, 'library-media-uploader')).toMatchObject({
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
    props: { clearable: true, placeholder: 'Search by exact file name' },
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
