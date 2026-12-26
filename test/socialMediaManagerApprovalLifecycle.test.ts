import { expect, test } from 'bun:test';

import type { BindingValue } from '@ankhorage/contracts';

import { createHost } from './socialMediaManagerComposerHost';

const RUN = 'run-7';
const CALENDAR_SLOT = 'social-manager.projects.social.publications.calendar.list';
const CONTENT_SLOT = 'social-manager.projects.social.content.list';
const RESOLVE = 'publications.approval.resolve';

/*** Build one active run as the host Calendar publishes it. */
function queued(approvalStatus: string): BindingValue {
  return [{ id: RUN, title: 'Launch', metadata: { approvalStatus, publicationStatus: 'pending' } }];
}

/*** Create a host with one selected request and the answers a decision needs. */
function approvalHost(decision: string) {
  const host = createHost(
    {
      [RESOLVE]: { id: `social-approval:${RUN}`, runId: RUN, status: decision },
      'publications.calendar.list': [],
      'content.list': [],
    },
    { approval: { runId: RUN } },
  );
  host.seed(CALENDAR_SLOT, queued('pending'));
  return host;
}

/*** Count the decisions the host received. */
function decisions(host: ReturnType<typeof createHost>): number {
  return host.operations().filter((operation) => operation === RESOLVE).length;
}

test('A recorded decision removes the actions and cannot be sent twice', async () => {
  for (const [componentId, decision, feedback] of [
    ['approvals-approve', 'approved', 'Approved. Not published yet.'],
    ['approvals-reject', 'rejected', 'Rejected. It will not be published.'],
  ] as const) {
    const host = approvalHost(decision);
    expect(host.prop('approvals-actions', 'when')).toBe(true);

    await host.dispatch(componentId);
    await host.dispatch(componentId);

    expect(decisions(host)).toBe(1);
    expect(host.read('approval.runId')).toBeUndefined();
    expect(host.prop('approvals-actions', 'when')).toBe(false);
    expect(host.prop('approvals-table', 'rows')).toEqual([]);
    expect(host.prop('approvals-feedback', 'text')).toStartWith(feedback);
  }
});

test('A refused decision keeps the request selected and says that nothing was recorded', async () => {
  const host = approvalHost('approved');
  host.failing.add(RESOLVE);
  // An earlier status read of the same run must not pass for the answer to this decision.
  host.seed('social-manager.publication.approval', { runId: RUN, status: 'pending' });

  await host.dispatch('approvals-approve');

  expect(host.read('approval.runId')).toBe(RUN);
  expect(host.prop('approvals-feedback', 'text')).toBe(
    'The decision was not recorded. Refresh the inbox and try again.',
  );
});

test('A run whose approval is no longer pending offers no decision', async () => {
  for (const status of ['approved', 'rejected', 'expired']) {
    const host = approvalHost('approved');
    host.seed(CALENDAR_SLOT, queued(status));

    await host.dispatch('approvals-approve');

    expect(host.prop('approvals-actions', 'when')).toBe(false);
    expect(decisions(host)).toBe(0);
  }
});

test('Selecting a request previews exactly the revision its run pins', async () => {
  const preview = { destinationIndex: 0, draftId: 'draft-1', revision: 2, text: 'Pinned caption' };
  const host = createHost({ 'preview.prepare': preview });
  host.seed(CALENDAR_SLOT, queued('pending'));
  host.seed(CONTENT_SLOT, [{ runId: RUN, draftId: 'draft-1', destinationIndex: 0, revision: 2 }]);

  await host.dispatch('approvals-table', 'rowActivate', { rowId: RUN }, 'dataTable.rowActivate');

  expect(host.calls).toEqual([
    {
      operation: 'preview.prepare',
      input: { destinationIndex: 0, draftId: 'draft-1', revision: 2 },
    },
  ]);
});

test('Only a succeeded run is listed as a published post', () => {
  const host = createHost();
  host.seed(
    CONTENT_SLOT,
    ['pending', 'running', 'waiting_for_approval', 'failed', 'succeeded'].map((status) => ({
      id: `publication:${status}`,
      kind: 'publication',
      status,
      title: status,
    })),
  );

  expect(host.prop('published-list', 'rows')).toEqual([
    expect.objectContaining({ title: 'succeeded' }),
  ]);
});
