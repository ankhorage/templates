import { expect, test } from 'bun:test';

import { channel, createHost, draft, type } from './socialMediaManagerComposerHost';

test('Using an asset autosaves and keeps the title, caption, and destination of a new post', async () => {
  const host = createHost(
    {},
    {
      draft: { title: 'Launch', text: 'Caption', ...channel },
      library: { previewUrl: 'https://media.example.test/9', selectedMediaId: 'media-9' },
    },
  );

  await host.dispatch('library-use-in-post');

  expect(host.operations()).toEqual(['drafts.create']);
  expect(host.read('draft')).toMatchObject({
    title: 'Launch',
    text: 'Caption',
    mediaId: 'media-9',
    ...channel,
  });
  expect(host.read('content.selected-media')).toBe('https://media.example.test/9');
});

test('A draft without media or destination is saved with empty arrays', async () => {
  const host = createHost({}, { draft: { text: '' } });

  await type(host, 'composer-title-input', 'Idea');

  expect(host.calls).toEqual([
    {
      operation: 'drafts.create',
      input: { body: { destinations: [], mediaIds: [], text: '', title: 'Idea' } },
    },
  ]);
  expect(host.prop('composer-draft-status', 'children')).toBe('Draft · Saved');
});

test('Opening a saved draft restores its destination and drops values of the previous one', async () => {
  const host = createHost(
    {
      'drafts.read': draft({
        mediaIds: [],
        text: 'Body',
        title: 'Saved',
        destinations: [{ ...channel, text: 'Body', mediaIds: [] }],
      }),
      'connections.destinations.list': [
        { granted: true, target: { ...channel, accountId: '@brand' } },
      ],
    },
    {
      draft: { mediaId: 'stale-media' },
      content: { 'selected-media': 'https://media.example.test/stale' },
      schedule: { date: '2026-12-30', time: '10:00' },
    },
  );
  host.seed('social-manager.projects.social.content.list', [
    { id: 'draft:draft-1', kind: 'draft', draftId: 'draft-1' },
  ]);

  await host.dispatch(
    'content-draft-table',
    'rowActivate',
    { rowId: 'draft:draft-1' },
    'dataTable.rowActivate',
  );

  expect(host.read('draft')).toMatchObject({
    id: 'draft-1',
    revision: 3,
    title: 'Saved',
    text: 'Body',
    ...channel,
  });
  expect(host.read('draft.mediaId')).toBeUndefined();
  expect(host.read('content.selected-media')).toBeUndefined();
  expect(host.read('schedule.date')).toBeUndefined();
  expect(host.operations()).toEqual(['drafts.read', 'connections.destinations.list']);
  expect(host.prop('composer-draft-status', 'children')).toBe('Draft · Saved');
  expect(host.lifecycle.status).toBe('success');
});

test('Publication sends the autosaved revision and reports approval instead of success', async () => {
  const host = createHost(
    {
      'content.list': [],
      'publications.publish': { approvalId: 'a', run: { id: 'r', status: 'waiting_for_approval' } },
      'publications.calendar.list': [],
      'publications.scheduled.list': [],
      'publications.history.list': [],
      'publications.receipts.list': [],
    },
    { draft: { text: 'Caption', ...channel }, publish: { mode: 'now' } },
  );

  await type(host, 'composer-title-input', 'Launch');
  expect(host.prop('composer-publish-now', 'disabled')).toBe(false);
  host.calls.length = 0;
  await host.dispatch('composer-publish-now');

  expect(host.operations()).toEqual([
    'publications.publish',
    'publications.approval.status',
    'publications.execution.status',
    'publications.calendar.list',
    'publications.calendar.list',
    'publications.scheduled.list',
    'publications.history.list',
    'publications.receipts.list',
    'drafts.list',
    'content.list',
  ]);
  expect(host.calls[0]?.input).toEqual({ destinationIndex: 0, draftId: 'draft-1', revision: 1 });
  expect(host.prop('composer-publication-status', 'text')).toBe(
    'Awaiting approval. Not published yet.',
  );

  await type(host, 'composer-title-input', 'Edited');
  expect(host.prop('composer-publication-status', 'text')).toBe('');
});

test('A failed save stays visible and cannot schedule the previous revision', async () => {
  const host = createHost(
    {},
    {
      content: { editorMode: 'draft' },
      draft: { id: 'draft-1', revision: 2, ...channel, savedSignature: 'old' },
      schedule: { date: '2026-12-30', time: '10:00' },
    },
  );
  host.failing.add('drafts.update');

  await type(host, 'composer-title-input', 'Changed');

  expect(host.operations()).toEqual(['drafts.update']);
  expect(host.lifecycle.status).toBe('error');
  expect(host.prop('composer-draft-status', 'children')).toBe('Draft · Save failed');
  await host.dispatch('schedule-confirm');
  expect(host.operations()).toEqual(['drafts.update']);
  expect(host.read('draft.title')).toBe('Changed');
});

test('A failed upload keeps the current image and stops follow-up requests', async () => {
  const host = createHost({}, { draft: { mediaId: 'media-1' } });

  await host.dispatch(
    'composer-media-uploader',
    'uploadRequest',
    { asset: { kind: 'local' } },
    'uploader.uploadRequest',
  );

  expect(host.operations()).toEqual(['media.upload']);
  expect(host.read('draft.mediaId')).toBe('media-1');
  expect(host.lifecycle.status).toBe('error');
});

test('Schedule controls appear only for scheduling and ask for the missing time', () => {
  const later = createHost({}, { draft: channel });
  const now = createHost({}, { publish: { mode: 'now' } });

  expect(later.prop('composer-schedule-field', 'when')).toBe(true);
  expect(now.prop('composer-schedule-field', 'when')).toBe(false);
  expect(now.prop('composer-publish-now-action', 'when')).toBe(true);
  expect(now.prop('composer-schedule-action', 'when')).toBe(false);
});
