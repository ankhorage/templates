import { expect, test } from 'bun:test';

import type { BindingValue, UiNode } from '@ankhorage/contracts';

import { createHost, manifest } from './socialMediaManagerComposerHost';

const runtime = await import('@ankhorage/runtime');
const CALENDAR_SLOT = 'social-manager.projects.social.publications.calendar.list';
const DRAFTS_SLOT = 'social-manager.projects.social.drafts.list';
const HISTORY_SLOT = 'social-manager.projects.social.publications.history.list';

/*** Build one enriched Calendar event as the Calendar loader retains it. */
function calendarEvent(id: string, title: string, publicationStatus: string) {
  return {
    id,
    title,
    status: 'confirmed',
    range: { allDay: false, start: '2026-12-30T09:00:00.000Z', timeZone: 'Etc/UTC' },
    metadata: {
      provider: 'instagram',
      mediaIds: ['media-1'],
      publicationStatus,
      media: { url: `blob:${id}` },
    },
  };
}

/*** Build one publication attempt as the Projects draft listing attaches it. */
function attempt(runId: string, draftId: string, status: string) {
  return {
    runId,
    draftId,
    revision: 2,
    destinationIndex: 0,
    destination: 'account-1',
    title: 'Pinned title',
    provider: 'linkedin',
    status,
    plannedAt: '2026-12-30T09:00:00.000Z',
  };
}

const EVENTS = [
  calendarEvent('run-1', 'First post', 'pending'),
  calendarEvent('run-2', 'Second post', 'waiting_for_approval'),
] satisfies BindingValue;

const DRAFTS = [
  {
    id: 'draft-1',
    publications: [
      attempt('run-3', 'draft-1', 'cancelled'),
      attempt('run-4', 'draft-1', 'waiting_for_approval'),
    ],
  },
  { id: 'draft-2', publications: [attempt('run-5', 'draft-2', 'succeeded')] },
] satisfies BindingValue;

/*** Find one authored node across all screens. */
function node(id: string): UiNode {
  const find = (candidate: UiNode): UiNode | undefined =>
    candidate.id === id
      ? candidate
      : (candidate.children ?? []).map(find).find((match) => match !== undefined);
  const match = Object.values(manifest.screens)
    .map(({ root }) => find(root))
    .find((found) => found !== undefined);
  if (match === undefined) throw new Error(`Missing ${id}.`);
  return match;
}

/*** Resolve the records one authored repeat renders for the given host results and state. */
function records(
  id: string,
  resultSlots: Readonly<Record<string, BindingValue>>,
  state: Readonly<Record<string, BindingValue>>,
): readonly unknown[] {
  const owner = node(id);
  if (owner.repeat === undefined) throw new Error(`Missing ${id} repeat.`);
  return runtime.resolveRuntimeBindingExpressionSync(owner.repeat.source, {
    resultSlots,
    stateAdapter: runtime.createRuntimeMemoryStateAdapter({
      initialState: { 'social-media-manager': state },
    }),
  }) as readonly unknown[];
}

/*** Resolve one bound prop of a repeated detail node against its repeat record. */
function prop(componentId: string, name: string, item: unknown): unknown {
  const binding = new Map(Object.entries(manifest.dataBindings ?? {})).get(componentId);
  const expression = new Map(Object.entries(binding?.props ?? {})).get(name)?.value;
  if (expression === undefined) throw new Error(`Missing ${componentId}.${name} binding.`);
  return runtime.resolveRuntimeBindingExpressionSync(expression, { context: { item } });
}

/*** Activate one publication on the Calendar or in the queue and return the selected run. */
async function activate(componentId: 'calendar-schedule' | 'scheduled-queue', runId: string) {
  const host = createHost({ 'publications.cancel': { id: runId, status: 'cancelled' } });
  const calendar = componentId === 'calendar-schedule';
  await host.dispatch(
    componentId,
    calendar ? 'eventActivate' : 'rowActivate',
    calendar ? { eventId: runId } : { rowId: runId },
    calendar ? 'calendar.eventActivate' : 'dataTable.rowActivate',
  );
  return host;
}

test.each(['calendar-schedule', 'scheduled-queue'] as const)(
  'Activating a publication in %s exposes its details and keeps it cancellable',
  async (componentId) => {
    const host = await activate(componentId, 'run-2');
    const selected = host.read('queue.selectedPublicationId') as string;
    const items = records(
      'calendar-publication-record',
      { [CALENDAR_SLOT]: EVENTS },
      { queue: { selectedPublicationId: selected } },
    );
    const [item] = items;

    expect(items).toHaveLength(1);
    expect(prop('calendar-publication-title-value', 'text', item)).toBe('Second post');
    expect(prop('calendar-publication-channel-value', 'text', item)).toBe('Instagram');
    expect(prop('calendar-publication-status-value', 'text', item)).toBe('Awaiting approval');
    expect(prop('calendar-publication-image', 'source', item)).toBe('blob:run-2');
    expect(prop('calendar-publication-planned-at-value', 'rows', item)).toEqual([
      expect.objectContaining({ id: 'run-2', plannedAt: '2026-12-30T09:00:00.000Z' }),
    ]);

    await host.dispatch('scheduled-queue-cancel');
    expect(host.calls[0]).toEqual({ input: { runId: 'run-2' }, operation: 'publications.cancel' });
  },
);

test('A selection without exact owner data shows no other publication', () => {
  const withoutDetails = { ...calendarEvent('run-9', 'Social publication', 'pending') };
  Reflect.deleteProperty(withoutDetails, 'metadata');
  for (const selectedPublicationId of ['run-gone', 'run-9']) {
    expect(
      records(
        'calendar-publication-record',
        { [CALENDAR_SLOT]: [...EVENTS, withoutDetails] },
        { queue: { selectedPublicationId } },
      ),
    ).toEqual([]);
  }
  expect(node('calendar-publication-record').repeat?.empty).toHaveLength(1);
});

test('Content publication details follow the latest host row for their stable selection identity', () => {
  const selected = {
    content: {
      editorMode: 'publication',
      selection: [{ draftId: 'draft-1', id: 'publication:run-1', kind: 'publication' }],
    },
  };
  const initial = {
    draftId: 'draft-1',
    id: 'publication:run-1',
    kind: 'publication',
    provider: 'instagram',
    status: 'waiting_for_approval',
    title: 'Awaiting review',
  };
  const updated = { ...initial, status: 'cancelled', title: 'Cancelled by host' };

  for (const [row, title, status] of [
    [initial, 'Awaiting review', 'Awaiting approval'],
    [updated, 'Cancelled by host', 'Cancelled'],
  ] as const) {
    const [item] = records(
      'content-publication-record',
      { 'social-manager.projects.social.content.list': [row] },
      selected,
    );
    expect(prop('content-publication-title-value', 'text', item)).toBe(title);
    expect(prop('content-publication-status-value', 'text', item)).toBe(status);
  }
});

test('Calendar publications can be explicitly deselected', async () => {
  expect(node('calendar-publication-clear-selection')).toMatchObject({
    type: 'IconButton',
    props: { iconName: 'close', label: 'Close selected publication' },
  });
  const host = await activate('calendar-schedule', 'run-2');
  await host.dispatch('calendar-publication-clear-selection');
  expect(host.read('queue.selectedPublicationId')).toBeUndefined();
});

test('Post details list every attempt of exactly the shown draft', () => {
  const states = [
    { content: { editorMode: 'draft' }, draft: { id: 'draft-1' } },
    {
      content: {
        editorMode: 'publication',
        selection: [{ draftId: 'draft-1', id: 'publication:run-4', kind: 'publication' }],
      },
    },
  ];

  for (const state of states) {
    const items = records('content-post-history-record', { [DRAFTS_SLOT]: DRAFTS }, state);
    expect(items).toHaveLength(1);
    expect(prop('content-post-history-table', 'rows', items[0])).toEqual([
      expect.objectContaining({ id: 'run-3', revision: 2, status: 'cancelled' }),
      expect.objectContaining({ destination: 'account-1', id: 'run-4' }),
    ]);
  }
  expect(records('content-post-history-record', { [DRAFTS_SLOT]: DRAFTS }, {})).toEqual([]);
});

test('Post details and global history format statuses and instants', () => {
  for (const id of ['content-post-history-table', 'history-list']) {
    const columns = JSON.stringify(node(id).props?.columns);
    expect(columns).toContain('"kind":"dateTime"');
    expect(columns).toContain('"waiting_for_approval":"Awaiting approval"');
  }
  const host = createHost();
  host.seed(HISTORY_SLOT, [{ id: 'run-1', status: 'cancelled' }]);
  expect(host.prop('history-list', 'rows')).toEqual([{ id: 'run-1', status: 'cancelled' }]);
  expect(host.prop('history-list', 'timeZone')).toBe('Europe/Zurich');
});

test('Content screen loads the draft listing with its declared publication attempts', () => {
  expect(manifest.screens.content?.dataLoaders).toContainEqual({
    capability: 'api.social-manager.projects.social.drafts.list',
    result: DRAFTS_SLOT,
  });
  const declared = JSON.stringify(
    manifest.infra.apis?.['social-manager']?.endpoints.social?.operations[
      'projects.social.drafts.list'
    ],
  );
  expect(declared).toContain('"publications"');
});
