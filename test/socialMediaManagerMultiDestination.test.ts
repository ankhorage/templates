import { expect, test } from 'bun:test';

import {
  channel,
  type ComposerHost,
  createHost,
  draft,
  tick,
  type,
} from './socialMediaManagerComposerHost';

const second = { connectionId: 'connection-1', targetId: 'target-2' };
const savedContent = {
  title: 'Launch',
  text: 'First',
  mediaIds: [],
  destinations: [
    { ...channel, text: 'First', mediaIds: [] },
    { ...second, text: 'Second', mediaIds: [] },
  ],
};

/*** Compose two destinations through the same editor controls used for a new draft. */
async function composeTwoDestinations() {
  const host = createHost({
    'connections.destinations.list': [{ target: { ...channel, accountId: '@first' } }],
  });
  await type(host, 'composer-title-input', 'Launch');
  await type(host, 'composer-caption', 'Shared start');
  await host.dispatch('composer-connection-choice', 'press', {}, 'chip.press', {
    item: { connectionId: channel.connectionId },
  });
  await host.dispatch('composer-destination-choice', 'press', {}, 'chip.press', {
    item: { target: second },
  });
  return host;
}

/*** Select and remove the first record while retaining the other destination's content. */
async function removeFirstDestination(host: ComposerHost): Promise<void> {
  await host.dispatch('composer-selected-destination-choice', 'press', {}, 'chip.press', {
    item: { ...channel, text: 'Shared start', mediaIds: [] },
    runtime: { repeat: { index: 0 } },
  });
  expect(host.read('draft.text')).toBe('Shared start');
  expect(host.read('draft.selectedIndex')).toBe(0);
  await host.dispatch('composer-remove-destination', 'press', {}, 'button.press', {
    runtime: { repeat: { index: 0 } },
  });
  expect(host.read('draft.selectedDestinations')).toEqual([
    { ...second, text: 'Second caption', mediaIds: [] },
  ]);
  expect(host.read('draft.targetId')).toBe(second.targetId);
}

test('destinations are persisted, edited, selected, and removed independently', async () => {
  const host = await composeTwoDestinations();
  expect(host.read('draft.selectedIndex')).toBe(1);
  expect(host.read('draft.selectedDestinations')).toEqual([
    { ...channel, text: 'Shared start', mediaIds: [] },
    { ...second, text: 'Shared start', mediaIds: [] },
  ]);
  await type(host, 'composer-caption', 'Second caption');
  expect(host.read('draft.selectedDestinations')).toEqual([
    { ...channel, text: 'Shared start', mediaIds: [] },
    { ...second, text: 'Second caption', mediaIds: [] },
  ]);
  expect(host.calls.at(-1)?.operation).toBe('content.list');
  expect(
    host.calls.filter(({ operation }) => operation === 'drafts.update').at(-1)?.input,
  ).toMatchObject({
    body: {
      content: {
        destinations: [
          { ...channel, text: 'Shared start', mediaIds: [] },
          { ...second, text: 'Second caption', mediaIds: [] },
        ],
      },
    },
  });
  await removeFirstDestination(host);
}, 10_000);

test('a destination added during a running create is saved in the next revision', async () => {
  const host = createHost({
    'connections.destinations.list': [{ target: { ...channel, accountId: '@first' } }],
  });
  const releaseCreate = host.hold('drafts.create');
  const first = host.dispatch('composer-connection-choice', 'press', {}, 'chip.press', {
    item: { connectionId: channel.connectionId },
  });
  await tick(850);
  const added = host.dispatch('composer-destination-choice', 'press', {}, 'chip.press', {
    item: { target: second },
  });
  await tick(850);
  releaseCreate();
  await Promise.all([first, added]);
  expect(
    host.calls
      .filter(({ operation }) => operation.startsWith('drafts.'))
      .map(({ operation }) => operation),
  ).toEqual(['drafts.create', 'drafts.update']);
  expect(
    host.calls.filter(({ operation }) => operation === 'drafts.update').at(-1)?.input,
  ).toMatchObject({
    body: {
      content: {
        destinations: [
          { ...channel, text: '', mediaIds: [] },
          { ...second, text: '', mediaIds: [] },
        ],
      },
    },
  });
});

test('saved draft publication uses the selected destination index', async () => {
  const host = createHost({
    'drafts.read': draft(savedContent),
    'connections.destinations.list': [{ target: { ...channel, accountId: '@first' } }],
    'publications.publish': { run: { id: 'run-2', status: 'waiting_for_approval' } },
    'publications.approval.status': { runId: 'run-2', status: 'pending' },
    'publications.execution.status': { id: 'run-2', status: 'waiting_for_approval' },
    'preview.prepare': { target: { provider: 'instagram' }, text: 'Second' },
    'publications.calendar.list': [],
    'publications.scheduled.list': [],
    'publications.history.list': [],
    'publications.receipts.list': [],
    'content.list': [],
  });
  host.seed('social-manager.projects.social.content.list', [
    { id: 'draft:draft-1', kind: 'draft', draftId: 'draft-1' },
  ]);
  await host.dispatch(
    'content-draft-table',
    'rowActivate',
    { rowId: 'draft:draft-1' },
    'dataTable.rowActivate',
  );
  await host.dispatch('composer-selected-destination-choice', 'press', {}, 'chip.press', {
    item: savedContent.destinations[1],
    runtime: { repeat: { index: 1 } },
  });
  host.write('publish.mode', 'now');
  await host.dispatch('composer-publish-now');
  expect(host.calls.find(({ operation }) => operation === 'publications.publish')?.input).toEqual({
    draftId: 'draft-1',
    revision: 3,
    destinationIndex: 1,
  });
  expect(host.read('publication.runId')).toBe('run-2');
  await host.dispatch('composer-review-approval');
  expect(host.read('approval.runId')).toBe('run-2');
  expect(host.calls.find(({ operation }) => operation === 'preview.prepare')?.input).toEqual({
    draftId: 'draft-1',
    revision: 3,
    destinationIndex: 1,
  });
});

test('scheduling the second destination retains its saved revision and local time', async () => {
  const host = createHost({
    'drafts.read': draft(savedContent),
    'connections.destinations.list': [{ target: { ...channel, accountId: '@first' } }],
    'publications.schedule': { run: { id: 'run-3', status: 'waiting_for_approval' } },
    'publications.approval.status': { runId: 'run-3', status: 'pending' },
    'publications.execution.status': { id: 'run-3', status: 'waiting_for_approval' },
    'publications.calendar.list': [],
    'publications.scheduled.list': [],
    'publications.history.list': [],
    'publications.receipts.list': [],
    'content.list': [],
  });
  host.seed('social-manager.projects.social.content.list', [
    { id: 'draft:draft-1', kind: 'draft', draftId: 'draft-1' },
  ]);
  await host.dispatch(
    'content-draft-table',
    'rowActivate',
    { rowId: 'draft:draft-1' },
    'dataTable.rowActivate',
  );
  await host.dispatch('composer-selected-destination-choice', 'press', {}, 'chip.press', {
    item: savedContent.destinations[1],
    runtime: { repeat: { index: 1 } },
  });
  host.write('schedule.date', '2027-03-15');
  host.write('schedule.time', '10:30');
  await host.dispatch('schedule-confirm');
  expect(
    host.calls.find(({ operation }) => operation === 'publications.schedule')?.input,
  ).toMatchObject({
    draftId: 'draft-1',
    revision: 3,
    destinationIndex: 1,
    localDate: '2027-03-15',
    localTime: '10:30',
  });
  expect(host.read('publication.runId')).toBe('run-3');
});
