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
  expect(columns.map(({ id }) => id)).toEqual([
    'post',
    'channel',
    'plannedAt',
    'approval',
    'status',
  ]);
  expect(columns.at(-1)?.cell).toMatchObject({ kind: 'badge', label: 'status', variant: 'soft' });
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
        approval: 'metadata.approvalStatus',
        plannedAt: 'range.start',
        thumbnail: 'metadata.media.url',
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
  expect(calendar.dataLoaders?.[0]).toMatchObject({
    capability: 'api.social-manager.projects.social.publications.calendar.list',
    enrich: { item: { result: 'media' }, path: '' },
    result: 'social-manager.projects.social.publications.calendar.list',
  });
  for (const operation of ['publications.history.list', 'publications.receipts.list']) {
    expect(calendar.dataLoaders).toContainEqual({
      capability: `api.social-manager.projects.social.${operation}`,
      result: `social-manager.projects.social.${operation}`,
    });
  }
  expect(manifest.dataBindings?.['calendar-schedule']?.props?.events).toMatchObject({
    value: {
      kind: 'fallback',
      value: {
        kind: 'project',
        source: {
          capability: 'api.social-manager.projects.social.publications.calendar.list',
          result: 'social-manager.projects.social.publications.calendar.list',
        },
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
  expect(workspace?.props).toMatchObject({ direction: { base: 'column', xl: 'row' }, p: 'm' });
  expect(workspace?.children?.map(({ id }) => id)).toEqual([
    'calendar-dashboard-calendar-column',
    'calendar-history-column',
  ]);
  expectCalendarOwnedRegions(calendar.root);
  expect(findNode(calendar.root, 'calendar-schedule')).toMatchObject({
    type: 'Calendar',
    props: {
      view: 'week',
      eventPresentation: { thumbnail: 'metadata.media.url', title: 'title' },
    },
  });
  expectDashboardLoaders(manifest);
  expectPublishingQueue(manifest, calendar.root);
  expect(manifest.navigator.routes[1]?.navigator?.routes[0]).toMatchObject({
    icon: { name: 'calendar-outline', provider: 'Ionicons' },
  });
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
    capability: 'api.social-manager.projects.social.content.list',
    result: 'social-manager.projects.social.content.list',
    enrich: {
      path: '',
      item: {
        capability: 'api.social-manager.projects.social.media.content',
        input: { mediaId: { capability: 'runtime.repeat.item', path: 'mediaIds.0' } },
        result: 'media',
      },
    },
  });
  expect(findNode(content.root, 'content-master-detail')).toMatchObject({
    type: 'View',
  });
  expect(findNode(content.root, 'content-overview-pane')).toBeDefined();
  expect(findNode(content.root, 'content-editor-pane')).toBeDefined();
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

test('Social Media Manager owns the responsive media library through released explorer and host bindings', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { library } = manifest.screens;
  if (library === undefined) throw new Error('Missing Social Media Manager media library screen.');

  const masterDetail = findNode(library.root, 'library-workspace');
  const explorer = findNode(library.root, 'library-media-explorer');

  expect(library.root.children?.[1]?.props).toMatchObject({ scroll: false, width: 'wide' });
  expect(findNode(library.root, 'library-media-search')).toMatchObject({
    type: 'SearchInput',
    props: { clearable: true, placeholder: 'Search by exact file name' },
  });
  expect(masterDetail).toMatchObject({
    type: 'View',
    props: { direction: { base: 'column', lg: 'row' } },
  });
  expect(findNode(library.root, 'library-master-pane')).toBeDefined();
  expect(findNode(library.root, 'library-detail-pane')).toBeDefined();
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
  const bindings = JSON.stringify(manifest.dataBindings);
  expect(bindings).toContain('library-compact-use-in-post');
  expect(bindings).toContain('library-use-in-post');
  expect(bindings).toContain('projects.social.media.list');
  expect(bindings).toContain('draft.mediaId');
});

/*** Assert the editor uses released controls for compact field, media, and temporal composition. */
function expectContentEditorControls(root: UiNode): void {
  expect(findNode(root, 'content-master-detail')).toMatchObject({ type: 'View' });
  expect(findNode(root, 'content-editor-pane')).toMatchObject({ type: 'View' });
  expect(findNode(root, 'composer-title-field')).toBeDefined();
  expect(findNode(root, 'composer-caption-field')).toBeDefined();
  expect(findNode(root, 'composer-media-uploader')).toMatchObject({
    type: 'Uploader',
    props: { type: 'image' },
  });
  expect(findNode(root, 'composer-remove-media')).toBeDefined();
  expect(findNode(root, 'schedule-date')).toMatchObject({ type: 'DatePicker' });
  expect(findNode(root, 'schedule-time')).toMatchObject({
    type: 'TimePicker',
    props: { stepMinutes: 30 },
  });
  expect(findNode(root, 'schedule-run-at')).toBeUndefined();
  expect(JSON.stringify(findNode(root, 'composer-preview')?.slots)).toContain(
    'composer-preview-image',
  );
}

/*** Assert media actions and temporal serialization remain bound to released host and Runtime APIs. */
function expectContentEditorBindings(manifest: AppManifest): void {
  const bindings = JSON.stringify(manifest.dataBindings);
  expect(bindings).toContain('api.social-manager.projects.social.media.upload');
  expect(bindings).toContain('composer-media-uploader');
  expect(manifest.dataBindings?.['schedule-date']?.componentType).toBe('DatePicker');
  expect(manifest.dataBindings?.['schedule-time']?.componentType).toBe('TimePicker');
  expect(bindings).toContain('schedule.date');
  expect(bindings).toContain('schedule.time');
  expect(bindings).not.toContain(':00.000Z');
}

test('Social Media Manager composes the Content editor from released labelled, media, and temporal controls', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { content } = manifest.screens;
  if (content === undefined) throw new Error('Missing Social Media Manager content screen.');

  expectContentEditorControls(content.root);
  expectContentEditorBindings(manifest);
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

/*** Resolve one required Social Media Manager screen without indexing a user-controlled object key. */
function requiredScreen(manifest: AppManifest, screenId: string) {
  const screen = new Map(Object.entries(manifest.screens)).get(screenId);
  if (screen === undefined) throw new Error(`Missing ${screenId} screen.`);
  return screen;
}

/*** Assert root workspace routes expose only their supported AppBar actions. */
function expectWorkspaceHeaders(manifest: AppManifest): void {
  for (const screenId of ['calendar', 'content', 'approvals']) {
    const header = findNode(
      requiredScreen(manifest, screenId).root,
      `${screenId}-workspace-header`,
    );
    expect((header?.slots?.actions ?? []).map(({ id }) => id)).toEqual(
      screenId === 'calendar' ? ['calendar-new-post'] : [],
    );
    expect(JSON.stringify(header)).not.toMatch(/notifications-outline|person-circle-outline/);
  }
}

/*** Assert More children retain an explicit compact back affordance. */
function expectMoreChildHeaders(manifest: AppManifest): void {
  for (const screenId of ['channels', 'library', 'analytics', 'audit', 'automation']) {
    const header = findNode(requiredScreen(manifest, screenId).root, `${screenId}-compact-header`);
    expect(header?.type).toBe('AppBar');
    expect(header?.slots?.leading).toMatchObject([{ id: `${screenId}-back`, type: 'IconButton' }]);
  }
}

test('Social Media Manager materializes the approved indigo workspace shell across desktop and compact routes', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const theme = new Map(Object.entries(manifest.themes)).get('studio-social');

  expect(manifest.activeThemeMode).toBe('light');
  expect(theme?.tokens?.typography?.headings?.['1']).toEqual({
    size: 32,
    lineHeight: 40,
    weight: 'bold',
  });
  expectWorkspaceHeaders(manifest);
  expectMoreChildHeaders(manifest);
  expect(findNode(requiredScreen(manifest, 'onboarding').root, 'onboarding-hero')).toBeUndefined();
  expect(findNode(requiredScreen(manifest, 'more').root, 'more-overview')).toBeDefined();
});
