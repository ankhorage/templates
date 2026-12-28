import { expect, test } from 'bun:test';

import type { BindingValue } from '@ankhorage/contracts';

import { createHost, manifest } from './socialMediaManagerComposerHost';

const runtime = await import('@ankhorage/runtime');
const CALENDAR_SLOT = 'social-manager.projects.social.publications.calendar.list';
const CONTENT_SLOT = 'social-manager.projects.social.content.list';
const REFRESH = [
  'publications.calendar.list',
  'media.content',
  'publications.scheduled.list',
  'publications.history.list',
  'publications.receipts.list',
];

/*** Build one Calendar event as Projects 2.2.1 publishes it for a pinned draft revision. */
function calendarEvent(id: string, publicationStatus: string) {
  return {
    id,
    title: 'Pinned launch title',
    status: publicationStatus === 'pending' ? 'tentative' : 'confirmed',
    range: {
      allDay: false,
      duration: 'PT1M',
      start: '2026-12-30T09:00:00.000Z',
      timeZone: 'Etc/UTC',
    },
    metadata: {
      provider: 'instagram',
      channel: 'instagram-professional',
      mediaIds: ['media-1', 'media-2'],
      publicationStatus,
      approvalStatus: 'pending',
    },
  };
}

const EVENTS = [
  calendarEvent('run-1', 'pending'),
  calendarEvent('run-2', 'waiting_for_approval'),
] satisfies BindingValue;

/*** Create a host that answers the publication reads and the authenticated media read. */
function publicationHost(initial: Readonly<Record<string, BindingValue>> = {}) {
  return createHost(
    {
      'publications.calendar.list': EVENTS,
      'publications.scheduled.list': [],
      'publications.history.list': [],
      'publications.receipts.list': [],
      'publications.cancel': { id: 'run-1', status: 'cancelled' },
      'publications.approval.resolve': { runId: 'run-2', status: 'approved' },
      'content.list': [],
      'media.content': { url: 'blob:launch' },
    },
    initial,
  );
}

/*** Run one screen's authored loaders and resolve a bound prop against the loaded result slots. */
async function loadScreen(screenId: string) {
  const screen = new Map(Object.entries(manifest.screens)).get(screenId);
  if (screen === undefined) throw new Error(`Missing ${screenId} screen.`);
  const inputs: unknown[] = [];
  const { resultSlots } = await runtime.executeRuntimeScreenOperationLoaders({
    executeCapability: ({ capability, input }) => {
      if (capability.endsWith('media.content')) inputs.push(input);
      const data = capability.endsWith('calendar.list')
        ? EVENTS
        : capability.endsWith('media.content')
          ? { url: 'blob:launch' }
          : [];
      return Promise.resolve({ data, diagnostics: [], ok: true as const });
    },
    loaders: screen.dataLoaders ?? [],
    screen,
  });
  return { inputs, resultSlots };
}

/*** Resolve one authored prop against explicit host results. */
function resolveProp(
  componentId: string,
  prop: string,
  resultSlots: Readonly<Record<string, unknown>>,
  state: Readonly<Record<string, BindingValue>> = {},
  context?: Readonly<Record<string, unknown>>,
): unknown {
  const binding = new Map(Object.entries(manifest.dataBindings ?? {})).get(componentId);
  const expression = new Map(Object.entries(binding?.props ?? {})).get(prop)?.value;
  if (expression === undefined) throw new Error(`Missing ${componentId}.${prop} binding.`);
  return runtime.resolveRuntimeBindingExpressionSync(expression, {
    ...(context === undefined ? {} : { context }),
    resultSlots: resultSlots as Record<string, BindingValue>,
    stateAdapter: runtime.createRuntimeMemoryStateAdapter({
      initialState: { 'social-media-manager': state },
    }),
  });
}

test('Calendar loader enriches the first pinned media and keeps the host event complete', async () => {
  const { inputs, resultSlots } = await loadScreen('calendar');
  const loader = manifest.screens.calendar?.dataLoaders?.[0];

  expect(loader).toMatchObject({
    enrich: { item: { result: 'media' }, targetPath: 'metadata.media' },
  });
  expect(inputs).toEqual([{ mediaId: 'media-1' }, { mediaId: 'media-1' }]);
  expect(resultSlots).toHaveProperty(
    [CALENDAR_SLOT],
    EVENTS.map((event) => ({
      ...event,
      metadata: { ...event.metadata, media: { url: 'blob:launch' } },
    })),
  );
  expect(resolveProp('calendar-schedule', 'events', resultSlots)).toEqual(
    EVENTS.map((event) => ({
      ...event,
      metadata: { ...event.metadata, media: { url: 'blob:launch' } },
    })),
  );
  expect(JSON.stringify(manifest.screens.calendar)).toContain(
    '"eventPresentation":{"thumbnail":"metadata.media.url","title":"title"}',
  );
});

test('Queue rows state the approval decision beside the run status', async () => {
  const { resultSlots } = await loadScreen('calendar');

  expect(resolveProp('scheduled-queue', 'rows', resultSlots)).toEqual([
    {
      approval: 'pending',
      channel: 'instagram-professional',
      id: 'run-1',
      plannedAt: '2026-12-30T09:00:00.000Z',
      provider: 'instagram',
      status: 'pending',
      thumbnail: 'blob:launch',
      title: 'Pinned launch title',
    },
    expect.objectContaining({ id: 'run-2', status: 'waiting_for_approval' }),
  ]);
});

test('Approval inbox lists every pending run, including one that is not yet due', async () => {
  const { resultSlots } = await loadScreen('approvals');

  expect(resolveProp('approvals-table', 'rows', resultSlots)).toEqual([
    expect.objectContaining({ id: 'run-1', provider: 'instagram' }),
    expect.objectContaining({ id: 'run-2', provider: 'instagram' }),
  ]);
});

test('Cancel and approval refresh the enriched events and keep the run identity', async () => {
  const cancel = publicationHost({ queue: { selectedPublicationId: 'run-1' } });
  await cancel.dispatch('scheduled-queue-cancel');

  expect(cancel.operations()).toEqual([
    'publications.cancel',
    'publications.calendar.list',
    'media.content',
    ...REFRESH.slice(1),
    'drafts.list',
    'content.list',
  ]);
  expect(cancel.calls[0]?.input).toEqual({ runId: 'run-1' });

  const approve = publicationHost({ approval: { runId: 'run-2' } });
  const approvedEvents = EVENTS.map((event) =>
    event.id === 'run-2'
      ? { ...event, metadata: { ...event.metadata, approvalStatus: 'approved' } }
      : event,
  );
  approve.respond('publications.calendar.list', approvedEvents);
  approve.seed(CALENDAR_SLOT, [{ id: 'run-2', metadata: { approvalStatus: 'pending' } }]);
  await approve.dispatch('approvals-approve');

  expect(approve.calls[0]?.input).toEqual({ runId: 'run-2', approved: true });
  expect(approve.operations()).toEqual([
    'publications.approval.resolve',
    'publications.calendar.list',
    'media.content',
    'media.content',
    'drafts.list',
    'content.list',
  ]);
  expect(approve.read('approval.runId')).toBeUndefined();
  expect(approve.prop('calendar-schedule', 'events')).toEqual(
    approvedEvents.map((event) => ({
      ...event,
      metadata: { ...event.metadata, media: { url: 'blob:launch' } },
    })),
  );
});

test('Tables label providers and statuses and format instants in the workspace time zone', () => {
  for (const componentId of ['content-draft-table', 'scheduled-queue', 'approvals-table']) {
    expect(resolveProp(componentId, 'timeZone', {})).toBe('Europe/Zurich');
    expect(
      resolveProp(componentId, 'timeZone', {}, { workspace: { timeZone: 'Asia/Tokyo' } }),
    ).toBe('Asia/Tokyo');
  }
  const tables = JSON.stringify(manifest.screens);
  expect(tables).toContain('"instagram":"Instagram"');
  expect(tables).toContain('"pending":"Scheduled"');
  expect(tables).toContain('"waiting_for_approval":"Awaiting approval"');
  expect(tables).toContain('{"kind":"dateTime","value":"plannedAt"}');
});

test('Publication details format the current authoritative publication record', () => {
  const item = {
    id: 'publication:run-1',
    plannedAt: '2026-12-30T09:00:00.000Z',
    provider: 'instagram',
    status: 'pending',
  };
  expect(resolveProp('content-publication-channel-value', 'text', {}, {}, { item })).toBe(
    'Instagram',
  );
  expect(resolveProp('content-publication-status-value', 'text', {}, {}, { item })).toBe(
    'Scheduled',
  );
  expect(resolveProp('content-publication-planned-at-value', 'rows', {}, {}, { item })).toEqual([
    { id: 'publication:run-1', plannedAt: '2026-12-30T09:00:00.000Z' },
  ]);
});

test('Content Hub rows carry the publication provider without adding draft suppression', () => {
  const rows = [
    { draftId: 'd', id: 'draft:d', kind: 'draft', title: 'Draft' },
    {
      approvalStatus: 'approved',
      draftId: 'd',
      id: 'publication:run-1',
      kind: 'publication',
      provider: 'linkedin',
      status: 'succeeded',
    },
  ];

  expect(resolveProp('content-draft-table', 'rows', { [CONTENT_SLOT]: rows })).toEqual([
    { draftId: 'd', id: 'draft:d', kind: 'draft', status: 'draft', title: 'Draft' },
    {
      approvalStatus: 'approved',
      draftId: 'd',
      id: 'publication:run-1',
      kind: 'publication',
      provider: 'linkedin',
      status: 'succeeded',
    },
  ]);
});
