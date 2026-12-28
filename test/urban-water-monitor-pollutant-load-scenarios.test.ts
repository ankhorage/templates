import { expect, test } from 'bun:test';

import {
  calculateUwmPollutantLoadScenario,
  compareUwmPollutantLoadScenarios,
  uwmEventRules,
} from '../src/index.js';
import type { UwmPollutantLoadScenarioInput } from '../src/index.js';

const range = (point: number, lower = point, upper = point) => ({ point, lower, upper });

const baseline: UwmPollutantLoadScenarioInput = {
  scenarioId: 'baseline-observed-event',
  pollutant: 'zinc',
  locationId: 'outfall-a',
  eventId: 'observed-event',
  intervalStart: '2026-06-01T09:00:00Z',
  intervalEnd: '2026-06-01T10:00:00Z',
  concentration: range(2, 1.5, 2.5),
  concentrationUnit: 'mg/L',
  runoff: { kind: 'measured_runoff_volume', volume: range(100, 80, 120), unit: 'm3' },
  bgiTreatment: {
    treatedRunoffFraction: range(0.5),
    retainedPollutantFraction: range(0.4),
    basis: 'Paired BGI monitoring protocol v2',
  },
  provenance: {
    modelName: 'screening-load-balance',
    modelVersion: '1.0.0',
    inputBasis: 'Measured event runoff and laboratory concentration',
    sources: [{ basis: 'Laboratory and flow records', reference: 'dataset:outfall-a-2026-06-01' }],
  },
};

test('calculates a partially retained pollutant load with physically consistent bounds', () => {
  const result = calculateUwmPollutantLoadScenario(baseline);

  expect(result).toMatchObject({
    status: 'complete',
    conversion: '1 mg/L = 0.001 kg/m3',
    incomingLoad: { lower: 0.12, point: 0.2, unit: 'kg', upper: 0.3 },
    candidate: {
      model_name: 'screening-load-balance',
      model_version: '1.0.0',
      parameter: 'zinc',
      unit: 'kg',
    },
  });
  if (result.status !== 'complete') throw new Error('Expected a complete calculation.');
  expect(result.bgiRetainedLoad?.point).toBeCloseTo(0.04);
  expect(result.downstreamLoad.lower).toBeCloseTo(0.096);
  expect(result.downstreamLoad.point).toBeCloseTo(0.16);
  expect(result.downstreamLoad.upper).toBeCloseTo(0.24);
  expect(result.candidate.value).toBeCloseTo(0.16);
  expect(result.candidate).not.toHaveProperty('id');
  expect(result.unresolvedMassPathways.join(' ')).toContain('not destroyed');
});

test('calculates zero downstream load for fully retained incoming pollutant load', () => {
  const result = calculateUwmPollutantLoadScenario({
    ...baseline,
    bgiTreatment: {
      treatedRunoffFraction: range(1),
      retainedPollutantFraction: range(1),
      basis: 'Paired BGI monitoring protocol v2',
    },
  });

  expect(result).toMatchObject({
    status: 'complete',
    downstreamLoad: { lower: 0, point: 0, unit: 'kg', upper: 0 },
  });
});

test('preserves incoming load when no retention assumptions are supplied', () => {
  const result = calculateUwmPollutantLoadScenario({
    scenarioId: 'derived-runoff-event',
    pollutant: baseline.pollutant,
    locationId: 'outfall-a',
    eventId: 'observed-event',
    intervalStart: baseline.intervalStart,
    intervalEnd: baseline.intervalEnd,
    concentration: range(1),
    concentrationUnit: 'mg/L',
    runoff: {
      kind: 'catchment_runoff',
      catchmentArea: range(1000),
      areaUnit: 'm2',
      precipitationDepth: range(20),
      precipitationUnit: 'mm',
      runoffCoefficient: range(0.5),
      coefficientUnit: '1',
    },
    provenance: baseline.provenance,
  });

  expect(result).toMatchObject({
    status: 'complete',
    incomingLoad: { point: 0.01 },
    downstreamLoad: { point: 0.01 },
  });
  expect(result.status === 'complete' && result.unresolvedMassPathways).toEqual([
    'No BGI treatment assumptions supplied; contaminant fate remains unknown.',
  ]);
});

test('compares explicitly supplied changed precipitation events without supplying a climate forecast', () => {
  const comparison = compareUwmPollutantLoadScenarios(baseline, {
    ...baseline,
    scenarioId: 'changed-event',
    runoff: { kind: 'measured_runoff_volume', volume: range(200), unit: 'm3' },
    provenance: {
      ...baseline.provenance,
      inputBasis: 'Explicit changed-event runoff scenario from climate study C-17',
      sources: [{ basis: 'Caller-supplied changed precipitation event', reference: 'study:C-17' }],
    },
  });

  expect(comparison).toMatchObject({
    status: 'complete',
    downstreamLoadDifference: { unit: 'kg' },
  });
  if (comparison.status !== 'complete') throw new Error('Expected a complete comparison.');
  expect(comparison.downstreamLoadDifference.point).toBeCloseTo(0.16);
  expect(uwmEventRules.calculatePollutantLoadScenario).toBe(calculateUwmPollutantLoadScenario);
  expect(uwmEventRules.comparePollutantLoadScenarios).toBe(compareUwmPollutantLoadScenarios);
});

test('reports incomplete and incompatible scenarios instead of calculating with missing or invalid inputs', () => {
  const incomplete = calculateUwmPollutantLoadScenario({ ...baseline, scenarioId: '' });
  const incompatible = compareUwmPollutantLoadScenarios(baseline, {
    ...baseline,
    pollutant: 'copper',
  });

  expect(incomplete).toMatchObject({
    status: 'incomplete',
    diagnostics: [{ kind: 'missing_input', message: 'Scenario identifier is required.' }],
  });
  expect(incompatible).toMatchObject({
    status: 'incompatible',
    diagnostics: [
      { kind: 'incompatible_input', message: 'Scenarios must name the same pollutant.' },
    ],
  });
});
