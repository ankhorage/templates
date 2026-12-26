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
    decisions.map(
      ([approval, status], index) =>
        expect.objectContaining({ approval, id: `run-${String(index)}`, status }) as unknown,
    ),
  );
  expect(host.prop('approvals-table', 'rows')).toEqual([expect.objectContaining({ id: 'run-0' })]);
});

test('Finished requests keep the host title, decision and execution status', () => {
  const host = createHost();
  const finished = [
    { approvalStatus: 'rejected', id: 'run-1', status: 'failed', title: 'Rejected post' },
    { approvalStatus: 'approved', id: 'run-2', status: 'failed', title: 'Failed post' },
    { approvalStatus: 'cancelled', id: 'run-3', status: 'cancelled', title: 'Cancelled post' },
  ];
  host.seed(HISTORY_SLOT, finished);

  expect(host.prop('history-list', 'rows')).toEqual(finished);
});
