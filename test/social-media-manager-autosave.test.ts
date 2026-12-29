import { expect, test } from 'bun:test';

import {
  channel,
  type ComposerHost,
  createHost,
  draft,
  manifest,
  tick,
  type,
} from './socialMediaManagerComposerHost';

const publicationResponses = {
  'content.list': [],
  'publications.publish': { run: { id: 'r', status: 'succeeded' } },
  'publications.calendar.list': [],
  'publications.scheduled.list': [],
  'publications.history.list': [],
  'publications.receipts.list': [],
};
const selected = {
  selectedIndex: 0,
  selectedDestinations: [{ ...channel, text: '', mediaIds: [] }],
};

/*** Keep only the draft writes of the recorded calls. */
function writes(host: ComposerHost): string[] {
  return host.operations().filter((operation) => /^drafts\.(create|update)$/.test(operation));
}

/*** Read the latest revision-checked update request. */
function lastInput(host: ComposerHost, operation: string): unknown {
  return host.calls.filter((call) => call.operation === operation).at(-1)?.input;
}

test('Edits to every composer field coalesce into one created draft', async () => {
  const host = createHost(
    {
      'connections.destinations.list': [{ target: { ...channel, accountId: '@brand' } }],
    },
    { draft: { mediaId: 'media-9' } },
  );
  const context = { item: { connectionId: channel.connectionId } };

  const edits = [type(host, 'composer-title-input', 'La')];
  await tick();
  edits.push(type(host, 'composer-title-input', 'Launch'));
  await tick();
  edits.push(type(host, 'composer-caption', 'Caption'));
  await tick();
  edits.push(host.dispatch('composer-connection-choice', 'press', {}, 'chip.press', context));
  await Promise.all(edits);

  const content = {
    title: 'Launch',
    text: 'Caption',
    mediaIds: ['media-9'],
    destinations: [{ ...channel, text: 'Caption', mediaIds: ['media-9'] }],
  };
  expect(host.operations()).toEqual([
    'connections.destinations.list',
    'drafts.create',
    'content.list',
  ]);
  expect(lastInput(host, 'drafts.create')).toEqual({ body: content });
  expect(host.read('draft.id')).toBe('draft-1');
  expect(host.prop('composer-draft-status', 'children')).toBe('Draft · Saved');

  await host.dispatch('composer-remove-media');

  expect(lastInput(host, 'drafts.update')).toEqual({
    draftId: 'draft-1',
    body: {
      expectedRevision: 1,
      content: {
        ...content,
        mediaIds: [],
        destinations: [{ ...channel, text: 'Caption', mediaIds: [] }],
      },
    },
  });
  expect(host.read('draft.revision')).toBe(2);
});

test('Edits during a running create or update follow it with the stored revision', async () => {
  const host = createHost();
  const releaseCreate = host.hold('drafts.create');
  const first = type(host, 'composer-title-input', 'One');
  await tick(850);
  expect(host.prop('composer-draft-status', 'children')).not.toBe('Draft · Saved');
  const second = type(host, 'composer-title-input', 'Two');
  await tick(850);
  releaseCreate();
  await Promise.all([first, second]);
  await tick(850);

  expect(writes(host)).toEqual(['drafts.create', 'drafts.update']);
  expect(lastInput(host, 'drafts.update')).toMatchObject({
    draftId: 'draft-1',
    body: { expectedRevision: 1, content: { title: 'Two' } },
  });

  const releaseUpdate = host.hold('drafts.update');
  const third = type(host, 'composer-title-input', 'Three');
  await tick(850);
  const fourth = type(host, 'composer-title-input', 'Four');
  releaseUpdate();
  await Promise.all([third, fourth]);

  expect(host.operations().filter((operation) => operation === 'drafts.create')).toHaveLength(1);
  expect(lastInput(host, 'drafts.update')).toMatchObject({
    body: { expectedRevision: 3, content: { title: 'Four' } },
  });
  expect(host.read('draft.revision')).toBe(4);
  expect(host.prop('composer-draft-status', 'children')).toBe('Draft · Saved');
}, 15_000);

test('Publish waits for the pending first save and for a pending update', async () => {
  const host = createHost(publicationResponses, {
    draft: { ...channel, ...selected },
    publish: { mode: 'now' },
  });

  const first = type(host, 'composer-title-input', 'Launch');
  await tick();
  await host.dispatch('composer-publish-now');
  await first;

  expect(host.operations().slice(0, 2)).toEqual(['drafts.create', 'publications.publish']);
  expect(lastInput(host, 'publications.publish')).toMatchObject({ revision: 1 });

  host.calls.length = 0;
  const second = type(host, 'composer-title-input', 'Launch today');
  await tick();
  await host.dispatch('composer-publish-now');
  await second;

  expect(host.operations().slice(0, 2)).toEqual(['drafts.update', 'publications.publish']);
  expect(lastInput(host, 'publications.publish')).toMatchObject({ revision: 2 });
});

test('A failed first save blocks preview, publication, and New post until a later save', async () => {
  const host = createHost(publicationResponses, {
    draft: { ...channel, ...selected },
    publish: { mode: 'now' },
  });
  host.failing.add('drafts.create');

  await type(host, 'composer-title-input', 'Launch');
  await tick(20);
  expect(host.prop('composer-draft-status', 'children')).toBe('Draft · Save failed');
  for (const action of ['composer-preview-draft', 'composer-publish-now', 'content-new-post']) {
    await host.dispatch(action);
  }

  expect(host.operations()).toEqual(['drafts.create']);
  expect(host.read('draft.title')).toBe('Launch');

  host.failing.clear();
  await type(host, 'composer-title-input', 'Launch again');
  await host.dispatch('composer-publish-now');

  expect(host.operations().slice(1, 4)).toEqual([
    'drafts.create',
    'content.list',
    'publications.publish',
  ]);
});

test('New post drains pending edits and never revives the previous draft', async () => {
  const host = createHost({ 'content.list': [] });

  const first = type(host, 'composer-title-input', 'First');
  await tick();
  await host.dispatch('content-new-post');
  await first;

  expect(host.operations()).toEqual(['drafts.create', 'drafts.list', 'content.list']);
  expect(host.read('draft.id')).toBeUndefined();
  expect(host.prop('composer-draft-status', 'children')).toBe('New draft');

  await host.dispatch('composer-remove-media');
  expect(host.read('draft.id')).toBeUndefined();

  await type(host, 'composer-title-input', 'Second');

  expect(host.operations()).toEqual([
    'drafts.create',
    'drafts.list',
    'content.list',
    'drafts.create',
    'content.list',
  ]);
  expect(host.read('draft.id')).toBe('draft-2');
});

test('Reopening a newer revision is not overwritten by an earlier save response', async () => {
  const content = { title: 'Remote', text: '', mediaIds: [], destinations: [] };
  const host = createHost(
    {
      'content.list': [{ id: 'draft:draft-1', kind: 'draft', draftId: 'draft-1' }],
      'drafts.read': draft(content, 7),
    },
    { draft: { id: 'draft-1', revision: 1 } },
  );

  await type(host, 'composer-title-input', 'Local');
  await host.dispatch(
    'content-draft-table',
    'rowActivate',
    { rowId: 'draft:draft-1' },
    'dataTable.rowActivate',
  );
  await host.dispatch('composer-remove-media');

  expect(host.operations().filter((operation) => operation.startsWith('drafts.'))).toEqual([
    'drafts.update',
    'drafts.read',
  ]);
  expect(host.read('draft.revision')).toBe(7);
});

test('The composer offers no manual save action', () => {
  expect(manifest.dataBindings?.['composer-save-draft']).toBeUndefined();
  expect(JSON.stringify(manifest.screens)).not.toContain('composer-save-draft');
});

test('New post after create and update never reactivates an earlier write response', async () => {
  const host = createHost({ 'content.list': [] });

  await type(host, 'composer-title-input', 'First');
  await type(host, 'composer-title-input', 'First updated');
  await host.dispatch('content-new-post');
  host.calls.length = 0;

  await host.dispatch('composer-remove-media');

  expect(host.operations()).toEqual([]);
  expect(host.read('draft.id')).toBeUndefined();
  expect(host.read('draft.revision')).toBeUndefined();
  expect(host.prop('composer-draft-status', 'children')).toBe('New draft');

  await type(host, 'composer-title-input', 'Second');

  expect(host.operations()).toEqual(['drafts.create', 'content.list']);
  expect(lastInput(host, 'drafts.create')).toMatchObject({ body: { title: 'Second' } });
  expect(host.read('draft.id')).toBe('draft-2');
  expect(host.read('draft.revision')).toBe(1);
});
