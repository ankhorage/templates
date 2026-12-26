import { expect, test } from 'bun:test';

import { createHost } from './socialMediaManagerComposerHost';

const CALENDAR_SLOT = 'social-manager.projects.social.publications.calendar.list';
const HISTORY_SLOT = 'social-manager.projects.social.publications.history.list';

test('The queue states the approval decision apart from the execution status', () => {
  const host = createHost();
  const decisions = [
    ['pending', 'pending'],
    ['approved', 'pending'],
    ['approved', 'running'],
  ] as const;
  host.seed(
    CALENDAR_SLOT,
    decisions.map(([approvalStatus, publicationStatus], index) => ({
      id: `run-${String(index)}`,
      metadata: { approvalStatus, publicationStatus },
    })),
  );

  expect(host.prop('scheduled-queue', 'rows')).toEqual(
    decisions.map(([approval, status], index) =>
      expect.objectContaining({ approval, id: `run-${String(index)}`, status }),
    ),
  );
  expect(host.prop('approvals-table', 'rows')).toEqual([expect.objectContaining({ id: 'run-0' })]);
});

test('Finished requests keep the host title, decision and execution status', () => {
  const host = createHost();
  const finished = [
    { id: 'run-1', title: 'Rejected post', approvalStatus: 'rejected', status: 'failed' },
    { id: 'run-2', title: 'Failed post', approvalStatus: 'approved', status: 'failed' },
    { id: 'run-3', title: 'Cancelled post', approvalStatus: 'cancelled', status: 'cancelled' },
  ];
  host.seed(HISTORY_SLOT, finished);

  expect(host.prop('history-list', 'rows')).toEqual(finished);
});
