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
  expect(bindings).not.toContain('thumbnailUri');
  expect(bindings).not.toContain('0.mediaId');
  expect(bindings).not.toContain('library-detail-dimensions');
  expect(bindings).not.toContain('library-detail-duration');
}

/*** Assert uploader transport, reloading, and Runtime-owned feedback remain declarative. */
function expectUploaderWorkflow(manifest: AppManifest): void {
  const uploader = manifest.dataBindings?.['library-media-uploader'];
  expect(uploader?.events?.uploadRequest?.[0]?.target).toMatchObject({
    capability: 'api.social-manager.projects.social.media.upload',
    input: { body: { capability: 'uploader.uploadRequest', path: 'payload.asset' } },
  });
  expect(uploader?.events?.uploadRequest?.[1]?.target.capability).toBe('state.set');
  expect(uploader?.events?.uploadRequest?.[2]?.target.capability).toBe(
    'api.social-manager.projects.social.media.list',
  );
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
  expect(manifest.navigator.routes[1]?.navigator?.routes[0]).toMatchObject({
    icon: { name: 'calendar-outline', provider: 'Ionicons' },
  });
});

test('Social Media Manager owns the responsive media library through released explorer and host bindings', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { library } = manifest.screens;
  if (library === undefined) throw new Error('Missing Social Media Manager media library screen.');

  const masterDetail = findNode(library.root, 'library-master-detail');
  const explorer = findNode(library.root, 'library-media-explorer');

  expect(library.root.props).toMatchObject({ scroll: false, width: 'wide' });
  expect(findNode(library.root, 'library-media-search')).toMatchObject({
    type: 'SearchInput',
    props: { clearable: true, placeholder: 'Search assets by exact name' },
  });
  expect(masterDetail).toMatchObject({
    type: 'MasterDetail',
    props: { activePane: 'master', desktopMode: 'split', masterWidth: 60 },
    children: [
      expect.objectContaining({ id: 'library-master-pane' }),
      expect.objectContaining({ id: 'library-detail-pane' }),
    ],
  });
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

test('Social Media Manager composes one owner-backed workspace header and valid Navigator icons', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const [, workspaceRoute] = manifest.navigator.routes;
  const routes = workspaceRoute?.navigator?.routes ?? [];

  expect(routes.map(({ icon, name }) => ({ icon, name }))).toEqual([
    { icon: { name: 'calendar-outline', provider: 'Ionicons' }, name: 'calendar' },
    { icon: { name: 'layers-outline', provider: 'Ionicons' }, name: 'content' },
    { icon: { name: 'shield-checkmark-outline', provider: 'Ionicons' }, name: 'approvals' },
    { icon: { name: 'share-social-outline', provider: 'Ionicons' }, name: 'channels' },
    { icon: { name: 'image-outline', provider: 'Ionicons' }, name: 'library' },
    { icon: { name: 'bar-chart-outline', provider: 'Ionicons' }, name: 'insights' },
    { icon: { name: 'grid-outline', provider: 'Ionicons' }, name: 'more' },
  ]);
  for (const screen of [
    manifest.screens.calendar,
    manifest.screens.content,
    manifest.screens.approvals,
    manifest.screens.channels,
    manifest.screens.library,
    manifest.screens.analytics,
  ]) {
    if (screen === undefined) throw new Error('Missing Social Media Manager workspace screen.');
    expect(screen.root.children?.[0]).toMatchObject({
      type: 'AppBar',
      props: { divider: true, safeAreaTop: true, title: 'Social Media Manager' },
      slots: { branding: [expect.objectContaining({ type: 'Heading' })] },
    });
  }
  expect(manifest.screens.more?.root.children?.[0]).toMatchObject({
    type: 'AppBar',
    props: { inverted: true, title: 'More' },
  });
  expect(
    findNode(manifest.screens.more?.root ?? { id: '', type: '' }, 'more-channels'),
  ).toMatchObject({
    props: {
      leadingIcon: { name: 'share-social-outline', provider: 'Ionicons' },
      trailingIcon: { name: 'chevron-forward-outline', provider: 'Ionicons' },
    },
  });
  expect(
    findNode(manifest.screens.calendar?.root ?? { id: '', type: '' }, 'workspace-header'),
  ).toBeUndefined();
});
