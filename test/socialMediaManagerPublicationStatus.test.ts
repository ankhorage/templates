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

/*** Describe the run status the host reports for the accepted publication. */
function execution(status: string): BindingValue {
  return { id: RUN, status, createdAt: '2026-12-25T10:00:00.000Z' };
}

/*** Describe the exact approval decision the host reports for the accepted publication. */
function approval(status: string): BindingValue {
  return { approvalId: `social-approval:${RUN}`, runId: RUN, status };
}

/*** Publish one saved draft that the host accepts as a still pending run. */
async function publish(run = 'pending', decision = 'pending'): Promise<ComposerHost> {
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
    { draft: { text: 'Caption', ...channel }, publish: { mode: 'now' } },
  );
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
});

test('Review approval selects the accepted run without sending or approving', async () => {
  const host = await publish();
  host.calls.length = 0;

  await host.dispatch('composer-review-approval');

  expect(host.read('approval')).toEqual({ runId: RUN, activePane: 'detail' });
  expect(host.operations()).toEqual([]);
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
  const host = await publish();
  host.failing.add('publications.approval.status');
  host.failing.add('publications.execution.status');

  await host.dispatch('composer-publish-now');

  expect(shown(host)).toEqual(['Request accepted. Not published yet.', 'Requested']);
  expect(host.prop('composer-check-status-action', 'when')).toBe(true);
});

test('A decision taken in Approvals updates the tracked run shown in the composer', async () => {
  const host = await publish();
  await host.dispatch('composer-review-approval');
  host.seed('social-manager.publication.approval', null);
  expect(host.prop('approvals-status', 'children')).toBe('pending');

  host.respond('publications.approval.resolve', approval('approved'));
  await host.dispatch('approvals-approve');

  expect(host.read('publication.approval')).toBe('approved');
  expect(shown(host)).toEqual(['Approved. Not published yet.', 'Approved']);
});
