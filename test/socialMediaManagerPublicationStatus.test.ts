import { expect, test } from 'bun:test';

import type { BindingValue } from '@ankhorage/contracts';

import {
  channel,
  type ComposerHost,
  createHost,
  manifest,
  type,
} from './socialMediaManagerComposerHost';

const RUN = 'run-7';
const selected = {
  selectedIndex: 0,
  selectedDestinations: [{ ...channel, text: 'Caption', mediaIds: [] }],
};

/*** Describe the run status the host reports for the accepted publication. */
function execution(status: string): BindingValue {
  return { id: RUN, status, createdAt: '2026-12-25T10:00:00.000Z' };
}

/*** Describe the exact approval decision the host reports for the accepted publication. */
function approval(status: string): BindingValue {
  return { approvalId: `social-approval:${RUN}`, runId: RUN, status };
}

/*** Publish one saved draft that the host accepts as a still pending run. */
async function publish(
  run = 'pending',
  decision = 'pending',
  unreadable: readonly string[] = [],
): Promise<ComposerHost> {
  const host = createHost(
    {
      'content.list': [],
      'publications.publish': {
        approvalId: `social-approval:${RUN}`,
        run: { id: RUN, status: 'pending' },
      },
      'publications.approval.status': approval(decision),
      'publications.execution.status': execution(run),
      'publications.calendar.list': [],
      'publications.scheduled.list': [],
      'publications.history.list': [],
      'publications.receipts.list': [],
    },
    {
      content: { activePane: 'detail', editorMode: 'draft' },
      draft: { text: 'Caption', ...channel, ...selected },
      publish: { mode: 'now' },
      schedule: { date: '2026-12-28', time: '09:30' },
    },
  );
  for (const operation of unreadable) host.failing.add(operation);
  await type(host, 'composer-title-input', 'Launch');
  await host.dispatch('composer-publish-now');
  return host;
}

/*** Read the feedback text and badge the composer currently shows. */
function shown(host: ComposerHost) {
  return [
    host.prop('composer-publication-status', 'text'),
    host.prop('composer-draft-status', 'children'),
  ];
}

test('An accepted run awaiting approval offers one explicit review action', async () => {
  const host = await publish();

  expect(shown(host)).toEqual(['Awaiting approval. Not published yet.', 'Awaiting approval']);
  expect(host.prop('composer-review-action', 'when')).toBe(true);
  expect(host.prop('composer-publish-now-action', 'when')).toBe(false);
  expect(host.prop('composer-schedule-action', 'when')).toBe(false);
  expect(host.prop('composer-publish-mode-field', 'when')).toBe(false);
  expect(host.read('draft')).toMatchObject({ id: 'draft-1', revision: 1 });
  expect(host.read('content.activePane')).toBe('master');
  expect(host.read('content.selection')).toBeUndefined();
});

test('Review approval selects the accepted run without sending or approving', async () => {
  const host = await publish();
  host.calls.length = 0;

  await host.dispatch('composer-review-approval');

  expect(host.read('approval')).toEqual({ runId: RUN, activePane: 'detail' });
  expect(host.operations()).toEqual(['preview.prepare']);
  expect(manifest.dataBindings?.['composer-review-approval']?.events?.press?.at(-1)).toMatchObject({
    target: { capability: 'navigator.navigate', input: { route: { value: '/approvals' } } },
  });
});

test('Published appears only once the host reports a succeeded run', async () => {
  const host = await publish();

  host.respond('publications.approval.status', approval('approved'));
  await host.dispatch('composer-check-status');
  expect(shown(host)).toEqual(['Approved. Not published yet.', 'Approved']);
  expect(host.prop('composer-review-action', 'when')).toBe(false);

  host.respond('publications.execution.status', execution('succeeded'));
  await host.dispatch('composer-check-status');
  expect(shown(host)).toEqual(['Published.', 'Published']);
  expect(host.prop('composer-check-status-action', 'when')).toBe(false);
});

test('Failed, cancelled, rejected, and expired requests are never shown as published', async () => {
  const outcomes = [
    ['failed', 'approved', 'Publication failed. Nothing was published.', 'Failed'],
    ['cancelled', 'pending', 'Publication cancelled.', 'Cancelled'],
    ['waiting_for_approval', 'rejected', 'Approval rejected. Not published.', 'Rejected'],
    ['pending', 'expired', 'Approval expired. Not published.', 'Approval expired'],
  ] as const;

  for (const [run, decision, text, badge] of outcomes) {
    const host = await publish(run, decision);
    expect(shown(host)).toEqual([text, badge]);
    expect(host.prop('composer-review-action', 'when')).toBe(false);
    expect(host.prop('composer-publish-now-action', 'when')).toBe(true);
  }
});

test('A status that cannot be read stays an unconfirmed accepted request', async () => {
  const host = await publish('pending', 'pending', [
    'publications.approval.status',
    'publications.execution.status',
  ]);

  expect(shown(host)).toEqual(['Request accepted. Not published yet.', 'Requested']);
  expect(host.prop('composer-check-status-action', 'when')).toBe(true);
});

test('A failed request retains the active editor and its saved draft', async () => {
  const host = createHost(
    { 'publications.schedule': { run: { id: RUN, status: 'pending' } } },
    {
      content: { activePane: 'detail', editorMode: 'draft' },
      draft: { id: 'draft-1', revision: 1, text: 'Caption', ...channel, ...selected },
      publish: { mode: 'later' },
      schedule: { date: '2026-12-29', time: '08:00' },
    },
  );
  host.failing.add('publications.schedule');

  await type(host, 'composer-title-input', 'Launch');
  await host.dispatch('schedule-confirm');

  expect(host.operations()).toContain('publications.schedule');
  expect(host.read('content.activePane')).toBe('detail');
  expect(host.read('draft')).toMatchObject({ id: 'draft-1', revision: 2, text: 'Caption' });
});

test('A scheduled post updates Calendar in the workspace time zone without a view change', async () => {
  const event = {
    id: RUN,
    title: 'Launch',
    range: {
      allDay: false,
      duration: 'PT1M',
      start: '2026-12-29T07:00:00.000Z',
      timeZone: 'Europe/Zurich',
    },
    metadata: {
      approvalStatus: 'pending',
      mediaIds: ['media-1'],
    },
  };
  const host = createHost(
    {
      'publications.schedule': { run: { id: RUN, status: 'pending' } },
      'publications.calendar.list': [event],
      'publications.scheduled.list': [],
      'publications.history.list': [],
      'publications.receipts.list': [],
      'media.content': { url: 'blob:launch' },
      'drafts.list': [],
    },
    {
      content: { activePane: 'detail', editorMode: 'draft' },
      draft: { id: 'draft-1', revision: 1, text: 'Caption', ...channel, ...selected },
      publish: { mode: 'later' },
      schedule: { date: '2026-12-29', time: '08:00' },
      workspace: { timeZone: 'Europe/Zurich' },
    },
  );

  await type(host, 'composer-title-input', 'Launch');
  await host.dispatch('schedule-confirm');

  expect(
    host.calls.find(({ operation }) => operation === 'publications.schedule')?.input,
  ).toMatchObject({
    localDate: '2026-12-29',
    localTime: '08:00',
    timeZone: 'Europe/Zurich',
  });
  expect(host.prop('calendar-schedule', 'timeZone')).toBe('Europe/Zurich');
  expect(host.prop('calendar-schedule', 'view')).toBe('week');
  expect(host.prop('calendar-schedule', 'events')).toEqual([
    { ...event, metadata: { ...event.metadata, media: { url: 'blob:launch' } } },
  ]);
  expect(host.read('content.activePane')).toBe('master');
  expect(host.read('draft')).toMatchObject({ id: 'draft-1', revision: 2 });
});

test('A decision taken in Approvals updates the tracked run shown in the composer', async () => {
  const host = await publish();
  await host.dispatch('composer-review-approval');
  host.seed('social-manager.projects.social.publications.calendar.list', [
    { id: RUN, metadata: { approvalStatus: 'pending' } },
  ]);

  host.respond('publications.approval.resolve', approval('approved'));
  await host.dispatch('approvals-approve');

  expect(host.read('publication.approval')).toBe('approved');
  expect(shown(host)).toEqual(['Approved. Not published yet.', 'Approved']);
});

test('A recorded decision closes only the editor that tracks its publication run', async () => {
  const host = createHost(
    {
      'content.list': [],
      'publications.approval.resolve': approval('approved'),
      'publications.calendar.list': [],
    },
    {
      approval: { runId: RUN },
      content: { activePane: 'detail', editorMode: 'draft' },
      draft: { id: 'draft-1', revision: 1, text: 'Caption', ...channel, ...selected },
      publication: { runId: RUN },
    },
  );
  host.seed('social-manager.projects.social.publications.calendar.list', [
    { id: RUN, metadata: { approvalStatus: 'pending' } },
  ]);

  await host.dispatch('approvals-approve');

  expect(host.read('content.activePane')).toBe('master');
  expect(host.read('content.selection')).toBeUndefined();
  expect(host.read('draft')).toMatchObject({ id: 'draft-1', revision: 1, text: 'Caption' });
});

/*** Press both request actions, switching the publishing choice without editing the draft. */
async function requestAgain(host: ComposerHost): Promise<string[]> {
  host.calls.length = 0;
  await host.dispatch('composer-publish-now');
  await host.dispatch(
    'composer-publish-mode',
    'valueChange',
    { value: 'later' },
    'segmentedControl.valueChange',
  );
  expect(host.read('publish.mode')).toBe('later');
  await host.dispatch('schedule-confirm');
  return host.operations().filter((name) => /^publications\.(publish|schedule)$/.test(name));
}

test('An outstanding run blocks another request for the unchanged revision', async () => {
  const outstanding = [
    ['pending', 'unknown', 'Request accepted. Not published yet.'],
    ['pending', 'pending', 'Awaiting approval. Not published yet.'],
    ['pending', 'approved', 'Approved. Not published yet.'],
    ['running', 'approved', 'Publishing. Not confirmed yet.'],
  ] as const;

  for (const [run, decision, text] of outstanding) {
    const host = await publish(run, decision === 'unknown' ? 'pending' : decision, [
      ...(decision === 'unknown'
        ? ['publications.approval.status', 'publications.execution.status']
        : []),
    ]);
    host.respond('publications.schedule', { run: { id: 'run-8', status: 'pending' } });
    await host.dispatch(
      'composer-publish-mode',
      'valueChange',
      { value: 'now' },
      'segmentedControl.valueChange',
    );

    expect(host.prop('composer-publish-now', 'disabled')).toBe(true);
    expect(host.prop('schedule-confirm', 'disabled')).toBe(true);
    expect(await requestAgain(host)).toEqual([]);
    expect(host.read('publication.runId')).toBe(RUN);
    expect(host.prop('composer-publication-status', 'text')).toBe(text);
    expect(host.prop('composer-check-status-action', 'when')).toBe(true);
    expect(host.read('draft')).toMatchObject({ id: 'draft-1', revision: 1 });
  }
});

test('An unsuccessful terminal run can be deliberately requested again', async () => {
  const outcomes = [
    ['failed', 'approved'],
    ['cancelled', 'pending'],
    ['timed_out', 'approved'],
    ['waiting_for_approval', 'rejected'],
    ['pending', 'expired'],
  ] as const;

  for (const [run, decision] of outcomes) {
    const host = await publish(run, decision);
    expect(host.prop('composer-publish-now', 'disabled')).toBe(false);
    host.calls.length = 0;

    await host.dispatch('composer-publish-now');

    expect(host.calls[0]).toEqual({
      operation: 'publications.publish',
      input: { destinationIndex: 0, draftId: 'draft-1', revision: 1 },
    });
  }
});

test('A saved edit allows a request while the previous revision is still outstanding', async () => {
  const host = await publish();
  await type(host, 'composer-title-input', 'Edited');
  host.calls.length = 0;

  await host.dispatch('composer-publish-now');

  expect(host.calls[0]).toEqual({
    operation: 'publications.publish',
    input: { destinationIndex: 0, draftId: 'draft-1', revision: 2 },
  });
});
