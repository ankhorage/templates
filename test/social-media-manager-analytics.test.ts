import { expect, test } from 'bun:test';

import type { BindingValue } from '@ankhorage/contracts';

import { type ComposerHost, createHost, manifest } from './socialMediaManagerComposerHost';

const provenance = {
  accountId: 'account-1',
  provider: 'instagram',
  targetId: 'target-1',
  tenantId: 'tenant',
};
const reach = { meaning: 'Estimated unique accounts.', providerMetricId: 'reach', unit: 'count' };
const likes = { meaning: 'Likes.', providerMetricId: 'likes', unit: 'count' };
const window = {
  endedAt: '2026-12-02T23:59:59Z',
  startedAt: '2026-12-01T00:00:00Z',
};
const observations = [
  {
    provenance,
    metric: reach,
    window,
    retrievedAt: '2026-12-03T08:00:00.000Z',
    availability: { basis: 'estimated', kind: 'available', value: 0 },
    freshness: 'stale',
  },
  {
    provenance,
    metric: likes,
    window,
    retrievedAt: '2026-12-03T08:00:00.000Z',
    availability: { kind: 'unavailable', reason: 'provider-unavailable' },
    freshness: 'fresh',
  },
];

/*** Build a host that answers with one destination and the declared metric support. */
function analyticsHost(): ComposerHost {
  return createHost({
    'connections.destinations.list': [{ granted: true, target: { targetId: 'target-1' } }],
    'analytics.capabilities': [
      { provenance, metric: reach, availability: { kind: 'supported' } },
      { provenance, metric: likes, availability: { kind: 'supported' } },
    ],
    'analytics.retrieve': observations,
  });
}

/*** Dispatch one Select choice. */
function choose(host: ComposerHost, componentId: string, value: string) {
  return host.dispatch(componentId, 'valueChange', { value }, 'select.valueChange');
}

/*** Choose an Instagram account, two metrics and a two-day reporting window. */
async function prepare(host: ComposerHost) {
  await choose(host, 'analytics-provider-filter', 'instagram-login');
  await choose(host, 'analytics-account-filter', 'connection-1');
  await host.dispatch(
    'analytics-metric-table',
    'selectionChange',
    { selectedRowIds: ['reach', 'likes'] },
    'dataTable.selectionChange',
  );
  for (const [componentId, value] of [
    ['analytics-window-from', '2026-12-01'],
    ['analytics-window-to', '2026-12-02'],
  ] as const) {
    await host.dispatch(componentId, 'valueChange', { value }, 'datePicker.valueChange');
  }
}

/*** Read the input of the latest call of one operation. */
function lastInput(host: ComposerHost, operation: string): unknown {
  return [...host.calls].reverse().find((call) => call.operation === operation)?.input;
}

test('Analytics asks about native metrics of the owned destination and retrieves the window', async () => {
  const host = analyticsHost();
  await prepare(host);

  expect(lastInput(host, 'analytics.capabilities')).toEqual({
    connectionId: 'connection-1',
    targetId: 'target-1',
    providerMetricIds: expect.arrayContaining(['reach', 'views', 'likes']) as unknown,
  });
  expect(host.prop('analytics-metric-table', 'rows')).toMatchObject([
    { id: 'reach', unit: 'count' },
    { id: 'likes', unit: 'count' },
  ]);
  expect(host.prop('analytics-load', 'disabled')).toBe(false);

  await host.dispatch('analytics-load');

  expect(lastInput(host, 'analytics.retrieve')).toEqual({
    body: {
      connectionId: 'connection-1',
      targetId: 'target-1',
      providerMetricIds: ['reach', 'likes'],
      maximumAgeMs: 3_600_000,
      window,
    },
  });
  expect(host.prop('analytics-results', 'when')).toBe(true);
  expect(host.prop('analytics-observation-table', 'rows')).toEqual([
    expect.objectContaining({
      id: 'reach',
      value: 0,
      basis: 'estimated',
      freshness: 'stale',
      startedAt: window.startedAt,
      provider: 'instagram',
    }),
  ]);
  const gaps = host.prop('analytics-unavailable-table', 'rows');
  expect(gaps).toEqual([expect.objectContaining({ id: 'likes', reason: 'provider-unavailable' })]);
  expect(JSON.stringify(gaps)).not.toContain('value');
});

test('Analytics shows no values after a failed request or under another selection', async () => {
  const host = analyticsHost();
  await prepare(host);
  await host.dispatch('analytics-load');

  host.failing.add('analytics.retrieve');
  await host.dispatch('analytics-load');
  expect(host.prop('analytics-results', 'when')).toBe(false);
  expect(host.prop('analytics-observation-table', 'rows')).toEqual([]);
  expect(host.prop('analytics-status', 'text')).toContain('No values are shown');

  host.failing.clear();
  await host.dispatch('analytics-load');
  await host.dispatch(
    'analytics-window-to',
    'valueChange',
    { value: '2026-12-09' },
    'datePicker.valueChange',
  );
  expect(host.prop('analytics-results', 'when')).toBe(false);
});

test('Analytics measures only a receipted publication when a post is selected', async () => {
  const host = analyticsHost();
  await prepare(host);
  await choose(host, 'analytics-source-filter', 'publication');
  expect(host.prop('analytics-load', 'disabled')).toBe(true);
  expect(host.prop('analytics-hint', 'text')).toBe('Choose a published post of this destination.');

  const publication: BindingValue = {
    runId: 'run-1',
    draftId: 'draft-1',
    revision: 2,
    destinationIndex: 0,
    title: 'Launch',
    receipt: { resourceId: 'media-1' },
  };
  await host.dispatch(
    'analytics-publications-table',
    'action',
    { rowId: 'run-1' },
    'dataTable.action',
    { item: { publications: [publication] } },
  );

  expect(lastInput(host, 'analytics.capabilities')).toEqual({
    draftId: 'draft-1',
    revision: 2,
    destinationIndex: 0,
    contentId: 'media-1',
    providerMetricIds: expect.arrayContaining(['reach', 'saved']) as unknown,
  });
});

test('Analytics requests nothing for a provider without published metric names', async () => {
  const host = analyticsHost();
  await choose(host, 'analytics-provider-filter', 'linkedin');
  await choose(host, 'analytics-account-filter', 'connection-1');

  expect(host.operations()).not.toContain('analytics.capabilities');
  expect(host.prop('analytics-hint', 'text')).toContain('No metric names are published');
});

test('Analytics declares the host operations and authors no figures or chart', () => {
  const { analytics } = manifest.screens;
  const operations = manifest.infra.apis?.['social-manager']?.endpoints.social?.operations ?? {};
  const authored = JSON.stringify(analytics);

  expect(operations['projects.social.analytics.retrieve']?.request?.schema).toBeDefined();
  expect(authored).not.toContain('LineChart');
  expect(authored).not.toContain('34,820');
  expect(authored).not.toContain('96,540');
});
