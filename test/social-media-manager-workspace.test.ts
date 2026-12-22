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

/*** Assert Calendar retains only the publication regions without dedicated workspace routes. */
function expectCalendarOwnedRegions(root: UiNode): void {
  expect(findNode(root, 'calendar-dashboard-calendar-column')?.props).toMatchObject({ flex: 65 });
  expect(findNode(root, 'calendar-history-column')).toBeDefined();
  expect(findNode(root, 'composer-title-input')).toBeUndefined();
  expect(findNode(root, 'calendar-connected-channels')).toBeUndefined();
  expect(findNode(root, 'calendar-media-grid')).toBeUndefined();
}

/*** Assert the queue uses the supported table cells and preserves host-owned cancellation. */
function expectPublishingQueue(manifest: AppManifest, root: UiNode): void {
  const queue = findNode(root, 'scheduled-queue');
  if (queue === undefined) throw new Error('Missing publishing queue.');
  expect(queue.type).toBe('DataTable');
  expect(queue.props?.rowKey).toBe('id');
  const columns = queue.props?.columns as readonly {
    readonly id: string;
    readonly cell?: unknown;
  }[];
  expect(columns.map(({ id }) => id)).toEqual(['post', 'channel', 'plannedAt', 'status']);
  expect(columns.at(-1)?.cell).toEqual({ kind: 'badge', label: 'status', variant: 'soft' });
  expectQueueRows(manifest);
  expectQueueCancellation(manifest);
}

/*** Assert the queue projects only the host-owned Calendar fields needed by its columns. */
function expectQueueRows(manifest: AppManifest): void {
  expect(manifest.dataBindings?.['scheduled-queue']?.props?.rows?.value).toMatchObject({
    kind: 'fallback',
    value: {
      kind: 'project',
      source: {
        capability: 'api.social-manager.projects.social.publications.calendar.list',
        result: 'social-manager.projects.social.publications.calendar.list',
      },
      fields: {
        channel: 'metadata.channel',
        plannedAt: 'range.start',
        thumbnail: 'metadata.thumbnail',
        title: 'title',
      },
    },
  });
}

/*** Assert cancellation receives the selected host run identity instead of a client-created value. */
function expectQueueCancellation(manifest: AppManifest): void {
  expect(
    manifest.dataBindings?.['scheduled-queue-cancel']?.events?.press?.[0]?.target,
  ).toMatchObject({
    capability: 'api.social-manager.projects.social.publications.cancel',
    input: {
      runId: { capability: 'state.social-media-manager', path: 'queue.selectedPublicationId' },
    },
  });
}

function expectDashboardLoaders(manifest: AppManifest): void {
  const { calendar } = manifest.screens;
  if (calendar === undefined) throw new Error('Missing Social Media Manager calendar screen.');
  for (const operation of [
    'publications.calendar.list',
    'publications.history.list',
    'publications.receipts.list',
  ]) {
    expect(calendar.dataLoaders).toContainEqual({
      capability: `api.social-manager.projects.social.${operation}`,
      result: `social-manager.projects.social.${operation}`,
    });
  }
  expect(manifest.dataBindings?.['calendar-schedule']?.props?.events).toMatchObject({
    value: {
      kind: 'fallback',
      value: {
        capability: 'api.social-manager.projects.social.publications.calendar.list',
        result: 'social-manager.projects.social.publications.calendar.list',
      },
    },
  });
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

test('Social Media Manager keeps Calendar focused on calendar, queue, history, and receipts', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { calendar } = manifest.screens;
  if (calendar === undefined) throw new Error('Missing Social Media Manager calendar screen.');

  const workspace = findNode(calendar.root, 'calendar-dashboard');

  expect(workspace?.type).toBe('View');
  expect(workspace?.props).toMatchObject({ direction: { base: 'column', xl: 'row' } });
  expect(workspace?.children?.map(({ id }) => id)).toEqual([
    'calendar-dashboard-calendar-column',
    'calendar-history-column',
  ]);
  expectCalendarOwnedRegions(calendar.root);
  expect(findNode(calendar.root, 'calendar-schedule')).toMatchObject({
    type: 'Calendar',
    props: {
      view: 'week',
      eventPresentation: {
        leadingImage: 'metadata.channelIcon',
        status: 'status',
        thumbnail: 'metadata.thumbnail',
        title: 'title',
      },
      visibleTimeRange: { end: '18:00', start: '08:00' },
    },
  });
  expectDashboardLoaders(manifest);
  expectPublishingQueue(manifest, calendar.root);
  expect(JSON.stringify(manifest.navigator)).toContain('calendar-month');
});

test('Social Media Manager owns the responsive media library through released explorer and host bindings', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { library } = manifest.screens;
  if (library === undefined) throw new Error('Missing Social Media Manager media library screen.');

  const explorer = findNode(library.root, 'library-media-explorer');

  expect(library.root.props).toMatchObject({ scroll: false, width: 'wide' });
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

test('Social Media Manager adds the responsive Content Hub with host-owned draft revisions and the shared composer', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { content } = manifest.screens;
  if (content === undefined) throw new Error('Missing Social Media Manager content screen.');
  const [, workspaceRoute] = manifest.navigator.routes;
  if (workspaceRoute?.navigator === undefined) {
    throw new Error('Missing Social Media Manager workspace navigator.');
  }

  expect(workspaceRoute.navigator.routes.map(({ name }) => name)).toEqual([
    'calendar',
    'content',
    'approvals',
    'channels',
    'library',
    'insights',
    'more',
  ]);
  expect(content.dataLoaders).toContainEqual({
    capability: 'api.social-manager.projects.social.drafts.list',
    result: 'social-manager.projects.social.drafts.list',
  });
  expect(findNode(content.root, 'content-master-detail')).toMatchObject({
    type: 'MasterDetail',
    props: { masterWidth: 60 },
  });
  expect(findNode(content.root, 'content-draft-table')).toMatchObject({
    type: 'DataTable',
    props: { rowKey: 'id' },
  });
  expect(findNode(content.root, 'composer-preview')?.type).toBe('PostCard');
  expect(JSON.stringify(manifest.dataBindings?.['content-draft-table'])).toContain(
    'projects.social.drafts.read',
  );
  expect(JSON.stringify(manifest.dataBindings?.['content-draft-table'])).toContain(
    'draft.revision',
  );
  expect(JSON.stringify(manifest.dataBindings?.['content-draft-table'])).toContain(
    'content.activePane',
  );
});

test('Social Media Manager uses released primary-navigation visibility and More proxies', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const [, workspaceRoute] = manifest.navigator.routes;
  const routes = workspaceRoute?.navigator?.routes ?? [];
  const route = (name: string) => routes.find((candidate) => candidate.name === name);

  expect(route('more')).toMatchObject({
    path: '/more',
    primaryNavigation: { visibility: { expanded: false } },
  });
  for (const name of ['channels', 'library', 'insights']) {
    expect(route(name)?.primaryNavigation).toEqual({
      activeRouteName: 'more',
      visibility: { compact: false, medium: false },
    });
  }
  expect(
    findNode(manifest.screens.more?.root ?? { id: '', type: '' }, 'more-destinations'),
  ).toBeDefined();
  expect(manifest.dataBindings?.['more-channels']?.events?.press?.[0]?.target).toMatchObject({
    capability: 'navigator.navigate',
    input: { route: { value: '/channels' } },
  });
});
