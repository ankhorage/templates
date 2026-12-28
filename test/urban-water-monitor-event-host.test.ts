import { expect, test } from 'bun:test';

import type { BindingValue, EventBinding } from '@ankhorage/contracts';
import {
  createRuntimeMemoryStateAdapter,
  executeRuntimeBindingInvocation,
  resolveRuntimeBindingExpressionSync,
} from '@ankhorage/runtime';

import { uwmEventRules } from '../src/index.js';
import createUwmEventMonitoring from '../src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/createUwmEventMonitoring.js';

import { isBindingInvocation } from './fixtures/isBindingInvocation.js';

const bindings = new Map(Object.entries(createUwmEventMonitoring().dataBindings));

/** Run the bound press actions of one button and return the requests that leave the screen. */
async function pressAsync(
  componentId: string,
  state: Readonly<Record<string, string>>,
  context: Readonly<Record<string, BindingValue>> = {},
) {
  const requests: { capability: string; input: unknown }[] = [];
  const events: readonly EventBinding[] = bindings.get(componentId)?.events?.press ?? [];
  for (const { target } of events) {
    if (!isBindingInvocation(target)) throw new Error('Expected a capability invocation.');
    await executeRuntimeBindingInvocation(target, {
      context,
      stateAdapter: createStateAdapter(state),
      executeCapability: ({ capability, input }) => {
        // The runtime also asks here for an unset draft or an absent record field.
        if (!capability.startsWith('api.')) return Promise.resolve({ ok: false, diagnostics: [] });
        requests.push({ capability, input });
        return Promise.resolve({ ok: true, data: { data: [] } });
      },
    });
  }
  return requests;
}

/** Hold session drafts where the event screens keep them. */
function createStateAdapter(state: Readonly<Record<string, string>>) {
  return createRuntimeMemoryStateAdapter({ initialState: { uwmEvents: state } });
}

/** Evaluate the bound disabled state of one button. */
function isDisabled(componentId: string, state: Readonly<Record<string, string>>): unknown {
  const binding = bindings.get(componentId)?.props?.disabled;
  return binding === undefined
    ? undefined
    : resolveRuntimeBindingExpressionSync(binding.value, {
        stateAdapter: createStateAdapter(state),
      });
}

const observation = {
  evidence_class: 'measured',
  id: 'a',
  location_id: 'gauge',
  measured_at: '2026-05-01T10:00:00Z',
  parameter: 'rainfall',
  unit: 'mm',
  value: 1,
  value_state: 'quantified',
} as const;

const rainfallRule = {
  above: 0,
  basis: 'b',
  kind: 'rainfall',
  maximumGapMinutes: 15,
  parameter: 'rainfall',
  unit: 'mm',
} as const;

const rule = {
  ruleAbove: '0',
  ruleBasis: 'study protocol',
  ruleGap: '15',
  ruleKind: 'rainfall',
  ruleParameter: 'rainfall',
  ruleUnit: 'mm',
};

test('the exported rules accept stored rows', () => {
  expect(
    uwmEventRules.createCandidates(
      [
        {
          id: 'a',
          location_id: 'gauge',
          parameter: 'rainfall',
          evidence_class: 'measured',
          value_state: 'quantified',
          value: 1,
          unit: 'mm',
          measured_at: '2026-05-01T10:00:00.000Z',
        },
      ],
      [{ kind: 'overflow', above: 0, unit: 'mm', maximumGapMinutes: 15, basis: 'b' }],
    ),
  ).toEqual([]);
  expect(Object.keys(uwmEventRules).sort()).toEqual([
    'assessEvent',
    'calculatePollutantLoadScenario',
    'compareModelEstimates',
    'comparePollutantLoadScenarios',
    'createCandidates',
    'rankSamplingLocations',
  ]);
});

test('host operation results persist in the declared runtime result slots', async () => {
  const state = {
    ...rule,
    eventId: 'storm',
    windowAfter: '60',
    windowBasis: 'study',
    windowBefore: '0',
  };

  await expectResultSlotsAsync('uwm-event-derive', state, 'uwmEvents.candidates');
  await expectResultSlotsAsync('uwm-event-assess-run', state, 'uwmEvents.assessment');
  await expectResultSlotsAsync('uwm-event-rank-run', state, 'uwmEvents.priorities');
  await expectResultSlotsAsync('uwm-event-compare', state, 'uwmEvents.comparison');
});

test('the candidate action sends exactly the stated rule and needs no rain parameter for overflow', async () => {
  expect(await pressAsync('uwm-event-derive', rule)).toEqual([
    {
      capability: 'api.urban-water-monitor.projects.uwm.events.candidates',
      input: {
        body: {
          rules: [
            {
              above: 0,
              basis: 'study protocol',
              kind: 'rainfall',
              maximumGapMinutes: 15,
              parameter: 'rainfall',
              unit: 'mm',
            },
          ],
        },
      },
    },
  ]);
  expect(isDisabled('uwm-event-derive', rule)).toBe(false);
  expect(isDisabled('uwm-event-derive', { ...rule, ruleAbove: ' ' })).toBe(true);
  expect(isDisabled('uwm-event-derive', { ...rule, ruleParameter: '' })).toBe(true);
  expect(isDisabled('uwm-event-derive', { ...rule, ruleKind: 'overflow', ruleParameter: '' })).toBe(
    false,
  );
});

test('saving a candidate and an interpretation leaves ids and receipt times to the server', async () => {
  const [candidate] = uwmEventRules.createCandidates([observation], [rainfallRule]);
  const record = JSON.parse(JSON.stringify(candidate)) as BindingValue;
  const [created, reload] = await pressAsync('uwm-event-candidate-save', {}, { record });
  const [interpretation] = await pressAsync('uwm-event-new-save', {
    eventId: 'storm',
    newKind: 'source',
    newStatement: 'Roof runoff',
    newStatus: 'open',
    newBasis: 'One sample',
  });

  expect(created).toEqual({
    capability: 'api.urban-water-monitor.event.create',
    input: { body: record },
  });
  expect(reload?.capability).toBe('api.urban-water-monitor.event.list');
  expect(interpretation).toEqual({
    capability: 'api.urban-water-monitor.hypothesis.create',
    input: {
      body: {
        basis: 'One sample',
        event_id: 'storm',
        kind: 'source',
        statement: 'Roof runoff',
        status: 'open',
      },
    },
  });
});

test('evidence, priority and comparison actions call the host with the selected event', async () => {
  const state = { eventId: 'storm', windowAfter: '60', windowBasis: 'study', windowBefore: '0' };
  const evidence = {
    capability: 'api.urban-water-monitor.projects.uwm.events.evidence',
    input: {
      body: {
        eventId: 'storm',
        window: { basis: 'study', minutesAfter: 60, minutesBefore: 0 },
      },
    },
  };

  expect(await pressAsync('uwm-event-assess-run', state)).toEqual([evidence]);
  expect(await pressAsync('uwm-event-rank-run', state)).toEqual([evidence]);
  expect(await pressAsync('uwm-event-compare', state)).toEqual([
    {
      capability: 'api.urban-water-monitor.projects.uwm.measurements.compare',
      input: { body: { eventId: 'storm' } },
    },
  ]);
  expect(isDisabled('uwm-event-assess-run', { eventId: 'storm' })).toBe(true);
});

/** Execute one host operation and prove Runtime retains its response at the action's result slot. */
async function expectResultSlotsAsync(
  componentId: string,
  state: Readonly<Record<string, string>>,
  result: string,
) {
  const resultSlots = new Map<string, BindingValue | undefined>();
  const events: readonly EventBinding[] = bindings.get(componentId)?.events?.press ?? [];
  for (const { target } of events) {
    if (!isBindingInvocation(target)) throw new Error('Expected a capability invocation.');
    await executeRuntimeBindingInvocation(target, {
      stateAdapter: createStateAdapter(state),
      executeCapability: () => Promise.resolve({ ok: true, data: { data: [] } }),
      writeResultSlot: (slot, value) => {
        resultSlots.set(slot, value);
      },
    });
  }
  expect(Object.fromEntries(resultSlots)).toEqual({ [result]: { data: [] } });
}
