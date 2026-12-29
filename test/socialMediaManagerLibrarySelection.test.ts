import { expect, test } from 'bun:test';

import type { BindingValue } from '@ankhorage/contracts';

import {
  channel,
  type ComposerHost,
  createHost,
  draft,
  tick,
} from './socialMediaManagerComposerHost';

const GRIDS = ['library-media-explorer', 'library-compact-media-explorer'] as const;
const LIST_SLOT = 'social-manager.projects.social.media.list';
const MEDIA = ['media-1', 'media-2'].map((mediaId) => ({
  contentType: 'image/png',
  kind: 'image',
  mediaId,
  name: `${mediaId}.png`,
}));
const RESPONSES = {
  'media.content': { url: 'blob:authenticated' },
  'media.read': { contentType: 'image/png', mediaId: 'media-2' },
};

/*** Emit the events of one tile press in the order and timing MediaExplorer emits them. */
function pressTile(host: ComposerHost, grid: string, mediaId: string) {
  return Promise.all([
    host.dispatch(grid, 'selectionChange', { selectedIds: [mediaId] }, 'explorer.selectionChange'),
    host.dispatch(grid, 'activate', { id: mediaId }, 'explorer.activate'),
  ]);
}

/*** Create a host that already lists the persisted media. */
function libraryHost(initial: Record<string, BindingValue> = {}) {
  const host = createHost(RESPONSES, initial);
  host.seed(LIST_SLOT, MEDIA);
  return host;
}

for (const grid of GRIDS) {
  test(`${grid} loads details and the authenticated preview from one tile press`, async () => {
    const host = libraryHost();

    await pressTile(host, grid, 'media-2');

    expect(host.operations()).toEqual(['media.read', 'media.content']);
    expect(host.calls.map(({ input }) => input)).toEqual([
      { mediaId: 'media-2' },
      { mediaId: 'media-2' },
    ]);
    expect(host.read('library.selectedMediaId')).toBe('media-2');
    expect(host.read('library.selectedMediaIds')).toEqual(['media-2']);
    expect(host.read('library.previewUrl')).toBe('blob:authenticated');
    expect(host.prop('library-detail-content', 'when')).toBe(true);
    expect(host.prop('library-compact-content', 'when')).toBe(true);
    expect(host.lifecycle.status).toBe('success');
  });
}

test('clears the details and preview with the selection and loads them again on reselect', async () => {
  const host = libraryHost();
  await pressTile(host, GRIDS[0], 'media-2');

  await host.dispatch(GRIDS[0], 'selectionChange', { selectedIds: [] }, 'explorer.selectionChange');

  expect(host.read('library.selectedMediaId')).toBeUndefined();
  expect(host.read('library.previewUrl')).toBeUndefined();
  expect(host.prop('library-detail-content', 'when')).toBe(false);
  expect(host.operations()).toHaveLength(2);

  await pressTile(host, GRIDS[0], 'media-2');

  expect(host.read('library.previewUrl')).toBe('blob:authenticated');
  expect(host.operations()).toHaveLength(4);
});

for (const operation of ['media.read', 'media.content']) {
  test(`keeps no stale preview and stays failed when ${operation} fails`, async () => {
    const host = libraryHost();
    await pressTile(host, GRIDS[0], 'media-2');
    host.failing.add(operation);

    await pressTile(host, GRIDS[0], 'media-1');

    expect(host.read('library.selectedMediaId')).toBe('media-1');
    expect(host.read('library.previewUrl')).toBeUndefined();
    expect(host.lifecycle.status).toBe('error');
    expect(host.lifecycle.capability).toContain(operation);
  });
}

test('assigns the selected asset to the originally open draft and autosaves its revision', async () => {
  const content = {
    destinations: [{ ...channel, text: 'Caption', mediaIds: ['media-1'] }],
    mediaIds: ['media-1'],
    text: 'Caption',
    title: 'Title',
  };
  const host = createHost({
    ...RESPONSES,
    'connections.destinations.list': [{ granted: true, target: { ...channel, accountId: '@a' } }],
    'drafts.read': draft(content, 7),
  });
  host.seed(LIST_SLOT, MEDIA);
  host.seed('social-manager.projects.social.content.list', [
    { id: 'draft:draft-1', kind: 'draft', draftId: 'draft-1' },
  ]);
  await host.dispatch(
    'content-draft-table',
    'rowActivate',
    { rowId: 'draft:draft-1' },
    'dataTable.rowActivate',
  );
  expect(host.read('draft.mediaId')).toBe('media-1');

  await pressTile(host, GRIDS[1], 'media-2');
  await host.dispatch('library-compact-use-in-post');
  await tick(1200);

  const writes = host.calls.filter(({ operation }) => operation.startsWith('drafts.'));
  expect(writes.map(({ operation }) => operation)).toEqual(['drafts.read', 'drafts.update']);
  expect(writes[1]?.input).toMatchObject({
    body: {
      content: {
        destinations: [{ ...channel, text: 'Caption', mediaIds: ['media-2'] }],
        mediaIds: ['media-2'],
        text: 'Caption',
        title: 'Title',
      },
      expectedRevision: 7,
    },
    draftId: 'draft-1',
  });
  expect(host.read('draft.mediaId')).toBe('media-2');
  expect(host.read('draft.revision')).toBe(8);
  expect(host.read('content.selected-media')).toBe('blob:authenticated');
  expect(host.read('content.editorMode')).toBe('draft');
});

test('scopes selection loading and failure lines to the media grids', () => {
  const host = libraryHost();
  const visible = (prop: string, status: string, nodeId: string) => {
    Object.assign(host.lifecycle, { nodeId, status });
    return host.prop(prop, 'when');
  };

  for (const layout of ['library-detail', 'library-compact']) {
    for (const grid of GRIDS) {
      expect(visible(`${layout}-loading`, 'loading', grid)).toBe(true);
      expect(visible(`${layout}-error`, 'error', grid)).toBe(true);
    }
    expect(visible(`${layout}-loading`, 'loading', 'library-media-uploader')).toBe(false);
    expect(visible(`${layout}-error`, 'success', GRIDS[0])).toBe(false);
  }
});
