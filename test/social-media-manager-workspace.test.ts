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

/*** Assert the Calendar column outweighs the stacked composer and side column on wide screens. */
function expectCalendarDominantColumns(root: UiNode): void {
  expect(findNode(root, 'calendar-dashboard-calendar-column')?.props).toMatchObject({ flex: 65 });
  expect(findNode(root, 'calendar-dashboard-actions')?.props).toMatchObject({ flex: 35 });
  expect(findNode(root, 'calendar-dashboard-actions')?.children?.map(({ id }) => id)).toEqual([
    'calendar-dashboard-composer-column',
    'calendar-dashboard-side',
  ]);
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

function expectUploadAndThumbnailBindings(manifest: AppManifest): void {
  expect(
    manifest.dataBindings?.['calendar-media-uploader']?.events?.uploadRequest?.[0]?.target,
  ).toMatchObject({
    capability: 'api.social-manager.projects.social.media.upload',
    input: {
      body: { capability: 'uploader.uploadRequest', path: 'payload.asset' },
    },
  });
  expect(JSON.stringify(manifest.dataBindings?.['calendar-media-choice'])).toContain(
    '"capability":"context.item","path":"mediaId"',
  );
  expect(JSON.stringify(manifest.dataBindings?.['calendar-media-thumbnail'])).toContain(
    '"kind":"state"',
  );
  expect(JSON.stringify(manifest.screens.calendar?.dataLoaders)).toContain(
    'api.social-manager.projects.social.media.content',
  );
}

function expectDashboardLoaders(manifest: AppManifest): void {
  const { calendar } = manifest.screens;
  if (calendar === undefined) throw new Error('Missing Social Media Manager calendar screen.');
  for (const operation of [
    'publications.calendar.list',
    'publications.scheduled.list',
    'publications.history.list',
    'publications.receipts.list',
    'connections.list',
    'media.list',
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
  expect(manifest.dataBindings?.['library-filter-images']?.componentType).toBe('Chip');
  expect(manifest.dataBindings?.['library-filter-videos']?.componentType).toBe('Chip');
  expect(manifest.dataBindings?.['library-search']?.componentType).toBe('SearchInput');
  expect(manifest.dataBindings?.['library-detail-preview']?.componentType).toBe('Image');
  expect(manifest.dataBindings?.['library-use-in-post']?.componentType).toBe('Button');
  expect(manifest.dataBindings?.['library-delete-media']?.componentType).toBe('Button');

  const bindings = JSON.stringify(manifest.dataBindings);
  expect(bindings).toContain('api.social-manager.projects.social.media.list');
  expect(bindings).toContain('api.social-manager.projects.social.media.read');
  expect(bindings).toContain('api.social-manager.projects.social.media.content');
  expect(bindings).toContain('api.social-manager.projects.social.media.upload');
  expect(bindings).toContain('api.social-manager.projects.social.media.remove');
  expect(bindings).toContain('draft.mediaId');
  expect(bindings).toContain('library.search');
  expect(bindings).toContain('mediaId');
  expect(bindings).not.toContain('library-detail-dimensions');
  expect(bindings).not.toContain('library-detail-duration');
}

test('Social Media Manager composes the approved workspace with a Calendar-dominant desktop column from real ZORA components', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { calendar } = manifest.screens;
  if (calendar === undefined) throw new Error('Missing Social Media Manager calendar screen.');

  const workspace = findNode(calendar.root, 'calendar-dashboard');

  expect(workspace?.type).toBe('View');
  expect(workspace?.props).toMatchObject({ direction: { base: 'column', xl: 'row' } });
  expect(workspace?.children?.map(({ id }) => id)).toEqual([
    'calendar-dashboard-calendar-column',
    'calendar-dashboard-actions',
  ]);
  expectCalendarDominantColumns(calendar.root);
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
  expect(findNode(calendar.root, 'composer-title-input')?.type).toBe('TextInput');
  expect(findNode(calendar.root, 'composer-save-draft')?.type).toBe('Button');
  expect(findNode(calendar.root, 'calendar-connected-channels')?.repeat?.source).toMatchObject({
    value: { capability: 'api.social-manager.projects.social.connections.list' },
  });
  expect(findNode(calendar.root, 'calendar-connected-channel-mark')?.type).toBe('Avatar');
  expect(findNode(calendar.root, 'calendar-media-grid')?.repeat?.source).toMatchObject({
    value: { capability: 'api.social-manager.projects.social.media.list' },
  });
  expect(findNode(calendar.root, 'calendar-media-thumbnail')?.type).toBe('Image');
  expect(findNode(calendar.root, 'calendar-media-uploader')).toMatchObject({
    type: 'Uploader',
    props: { accept: 'image/*', type: 'image' },
  });
  expectUploadAndThumbnailBindings(manifest);
  expectDashboardLoaders(manifest);
  expectPublishingQueue(manifest, calendar.root);
  expect(JSON.stringify(manifest.navigator)).toContain('calendar-month');
});

test('Social Media Manager owns the responsive media library through released explorer and host bindings', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { library } = manifest.screens;
  if (library === undefined) throw new Error('Missing Social Media Manager media library screen.');

  const masterDetail = findNode(library.root, 'library-master-detail');
  const explorer = findNode(library.root, 'library-media-explorer');

  expect(library.root.props).toMatchObject({ scroll: false, width: 'wide' });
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
    'library',
    'approvals',
    'insights',
    'channels',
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
