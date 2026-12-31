import { expect, test } from 'bun:test';

import type {
  BindingInvocation,
  BindingValue,
  ComponentDataBindingRegistry,
} from '@ankhorage/contracts';
import {
  createRuntimeMemoryStateAdapter,
  resolveBindingInputMapSync,
  resolveRuntimeBindingExpressionSync,
  resolveRuntimeBindingValueSync,
} from '@ankhorage/runtime';

import createBgiEffectSection from '../src/templates/categories/business-productivity/urban-water-monitor/science/createBgiEffectSection.js';
import createEffectSection from '../src/templates/categories/business-productivity/urban-water-monitor/science/createEffectSection.js';
import createScenarioSection from '../src/templates/categories/business-productivity/urban-water-monitor/science/createScenarioSection.js';

import { isBindingInvocation } from './fixtures/isBindingInvocation.js';

const SCENARIO = {
  scenarioId: 'baseline-rain',
  pollutant: 'zinc',
  intervalStart: '2026-01-01T00:00:00Z',
  intervalEnd: '2026-01-01T01:00:00Z',
  modelName: 'runoff model',
  modelVersion: '3',
  inputBasis: 'study protocol',
  sourceReference: 'study:42',
  sourceBasis: 'paired sample',
  concentration: { lower: '1', point: '2', upper: '3' },
  catchmentArea: { lower: '90', point: '100', upper: '110' },
  precipitationDepth: { lower: '8', point: '10', upper: '12' },
  runoffCoefficient: { lower: '0.4', point: '0.5', upper: '0.6' },
};

const SCENARIO_PAIR = {
  scenario: {
    baseline: SCENARIO,
    changed: {
      ...SCENARIO,
      scenarioId: 'changed-rain',
      precipitationDepth: { lower: '18', point: '20', upper: '22' },
    },
  },
};

const EFFECT = {
  effect: {
    assayName: 'assay',
    bioassayId: 'bioassay-1',
    calibrationProvenance: 'study:calibration',
    endpoint: 'growth',
    estimateId: 'estimate-1',
    inputMaximum: '10',
    inputMinimum: '0',
    inputName: 'zinc',
    inputUnit: 'mg/L',
    inputValue: '3',
    intercept: '1',
    method: 'calibration method',
    modelId: 'effect-model',
    modelVersion: '2',
    outputUnit: '%',
    sampleId: 'sample-1',
    slope: '2',
    uncertainty: '0.4',
    uncertaintyBasis: 'reported range',
  },
};

const BGI = {
  bgi: {
    pairId: 'pair-1',
    influent: {
      bioassayId: 'b1',
      coverageBasis: 'event window',
      flowBasis: 'metered',
      sampleId: 's1',
    },
    effluent: {
      bioassayId: 'b2',
      coverageBasis: 'event window',
      flowBasis: 'metered',
      sampleId: 's2',
    },
  },
};

/** Read the authored invocation of one scientific button. */
function action(bindings: ComponentDataBindingRegistry, id: string): BindingInvocation {
  const target = Object.entries(bindings).find(([key]) => key === id)?.[1].events?.press?.[0]
    ?.target;
  if (target === undefined || !isBindingInvocation(target))
    throw new Error(`Missing scientific invocation: ${id}`);
  return target;
}

/** Resolve a scientific request through the public Runtime binding evaluator. */
function request(
  invocation: BindingInvocation,
  science: BindingValue,
  slots: Readonly<Record<string, BindingValue>> = {},
): BindingValue | undefined {
  return resolveBindingInputMapSync(invocation.input, {
    stateAdapter: createRuntimeMemoryStateAdapter({
      initialState: { urbanWater: { science }, uwmEvents: { eventId: 'event-7' } },
    }),
    resultSlots: slots,
  });
}

test('scenario bindings preserve sourced assumptions, units and separate persistence', () => {
  const { bindings } = createScenarioSection();
  const calculated = action(bindings, 'uwm-science-baseline-calculate');
  const compared = action(bindings, 'uwm-science-load-compare');
  const saved = action(bindings, 'uwm-science-baseline-save');

  expect(calculated.capability).toBe('api.urban-water-monitor.projects.uwm.scenarios.calculate');
  expect(compared.capability).toBe('api.urban-water-monitor.projects.uwm.scenarios.compare');
  expect(request(calculated, SCENARIO_PAIR)).toMatchObject({
    body: {
      input: {
        eventId: 'event-7',
        concentration: { lower: 1, point: 2, upper: 3 },
        concentrationUnit: 'mg/L',
        runoff: {
          kind: 'catchment_runoff',
          catchmentArea: { point: 100 },
          areaUnit: 'm2',
          precipitationDepth: { point: 10 },
          precipitationUnit: 'mm',
          runoffCoefficient: { point: 0.5 },
          coefficientUnit: '1',
        },
        provenance: {
          modelName: 'runoff model',
          modelVersion: '3',
          inputBasis: 'study protocol',
          sources: [{ basis: 'paired sample', reference: 'study:42' }],
        },
      },
    },
  });
  expect(request(saved, SCENARIO_PAIR)).toMatchObject({
    body: { persist: true, input: { scenarioId: 'baseline-rain' } },
  });
  expect(request(compared, SCENARIO_PAIR)).toMatchObject({
    body: {
      baseline: { scenarioId: 'baseline-rain' },
      changed: { scenarioId: 'changed-rain', runoff: { precipitationDepth: { point: 20 } } },
    },
  });
});

test('scenario actions require a selected event and explicit assumptions', () => {
  const disabled =
    createScenarioSection().bindings['uwm-science-baseline-save']?.props?.disabled?.value;
  if (disabled === undefined) throw new Error('Missing scenario guard.');
  const withoutEvent = createRuntimeMemoryStateAdapter({
    initialState: { urbanWater: { science: SCENARIO_PAIR } },
  });
  const withEvent = createRuntimeMemoryStateAdapter({
    initialState: { urbanWater: { science: SCENARIO_PAIR }, uwmEvents: { eventId: 'event-7' } },
  });
  const withoutSource = createRuntimeMemoryStateAdapter({
    initialState: {
      urbanWater: { science: { scenario: { baseline: { ...SCENARIO, sourceBasis: '' } } } },
      uwmEvents: { eventId: 'event-7' },
    },
  });

  expect(resolveRuntimeBindingExpressionSync(disabled, { stateAdapter: withoutEvent })).toBe(true);
  expect(resolveRuntimeBindingExpressionSync(disabled, { stateAdapter: withEvent })).toBe(false);
  expect(resolveRuntimeBindingExpressionSync(disabled, { stateAdapter: withoutSource })).toBe(true);
});

test('effect binding carries explicit calibration and compares only selected records', () => {
  const { bindings } = createEffectSection();
  const predict = action(bindings, 'uwm-effect-predict');
  const save = action(bindings, 'uwm-effect-save');
  const compare = action(bindings, 'uwm-effect-compare');

  expect(request(predict, EFFECT)).toMatchObject({
    body: {
      sampleId: 'sample-1',
      inputValue: 3,
      inputUnit: 'mg/L',
      assumptions: {
        id: 'effect-model',
        version: '2',
        input_range: { maximum: 10, minimum: 0 },
        calibration: {
          provenance: 'study:calibration',
          relation: { intercept: 1, kind: 'linear', slope: 2 },
          reported_uncertainty: 0.4,
          uncertainty_basis: 'reported range',
        },
      },
    },
  });
  expect(request(save, EFFECT)).toMatchObject({ body: { persist: true, sampleId: 'sample-1' } });
  expect(request(compare, EFFECT)).toEqual({
    body: { bioassayId: 'bioassay-1', sampleId: 'sample-1', estimateIds: ['estimate-1'] },
  });
});

test('only an acknowledged storage response displays a saved estimate ID', () => {
  const receipt = createEffectSection().bindings['uwm-effect-save-receipt']?.props?.text;
  if (receipt === undefined) throw new Error('Missing storage receipt binding.');
  const failed = {
    'uwmScience.effect.saved': {
      data: { result: { status: 'evaluable' }, persistence: { status: 'failed' } },
    },
  };
  const saved = {
    'uwmScience.effect.saved': {
      data: { result: { status: 'evaluable' }, persisted: { data: { id: 'estimate-42' } } },
    },
  };

  expect(resolveRuntimeBindingValueSync(receipt, { resultSlots: failed })).toBe(
    'Stored estimate ID: not confirmed',
  );
  expect(resolveRuntimeBindingValueSync(receipt, { resultSlots: saved })).toBe(
    'Stored estimate ID: estimate-42',
  );
  expect(createEffectSection().bindings['uwm-effect-save']?.events?.press?.[1]).toMatchObject({
    target: {
      capability: 'api.urban-water-monitor.model_estimate.list',
      result: 'uwmLab.modelEstimates',
    },
    when: { operator: 'exists', source: { path: 'data.persisted' } },
  });
});

test('comparison output keeps a missing comparable result distinct from a zero difference', () => {
  const effect = createEffectSection().bindings['uwm-effect-compare-output-0']?.props?.text;
  const bgi = createBgiEffectSection().bindings['uwm-bgi-effect-compare-output-0']?.props?.text;
  if (effect === undefined || bgi === undefined)
    throw new Error('Missing comparison output binding.');

  expect(
    resolveRuntimeBindingValueSync(effect, {
      resultSlots: { 'uwmScience.effect.compared': { data: [] } },
    }),
  ).toBe('Measured minus modelled: not returned');
  expect(
    resolveRuntimeBindingValueSync(effect, {
      resultSlots: { 'uwmScience.effect.compared': { data: [{ difference: 0 }] } },
    }),
  ).toBe('Measured minus modelled: 0');
  expect(
    resolveRuntimeBindingValueSync(bgi, {
      resultSlots: { 'uwmScience.bgi.compared': { data: null } },
    }),
  ).toBe('Effluent minus influent effect: not returned');
});

test('incomplete scenario diagnostics remain individual returned messages', () => {
  const { nodes, bindings } = createScenarioSection();
  const actionNode = nodes.find(({ id }) => id === 'uwm-science-baseline-calculate-section');
  const diagnostics = actionNode?.children?.find(
    ({ id }) => id === 'uwm-science-baseline-calculate-detail-0',
  );
  const message = bindings['uwm-science-baseline-calculate-detail-0-item']?.props?.text;
  if (diagnostics?.repeat === undefined || message === undefined)
    throw new Error('Missing diagnostic bindings.');
  const resultSlots = {
    'uwmScience.baseline.calculated': {
      data: {
        status: 'incomplete',
        diagnostics: [{ kind: 'missing_input', message: 'Source interval is required.' }],
      },
    },
  };

  expect(resolveRuntimeBindingExpressionSync(diagnostics.repeat.source, { resultSlots })).toEqual(
    resultSlots['uwmScience.baseline.calculated'].data.diagnostics,
  );
  expect(
    resolveRuntimeBindingValueSync(message, {
      context: { record: resultSlots['uwmScience.baseline.calculated'].data.diagnostics[0] },
    }),
  ).toBe('Source interval is required.');
});

test('BGI pairing uses the selected persisted sample intervals', () => {
  const invocation = action(createBgiEffectSection().bindings, 'uwm-bgi-effect-compare');
  const samples = {
    'uwmBgi.samples': {
      data: [
        { id: 's1', interval_end: 'end', interval_start: 'start' },
        { id: 's2', interval_end: 'end', interval_start: 'start' },
      ],
    },
  };

  expect(invocation.capability).toBe('api.urban-water-monitor.projects.uwm.effects.bgi.compare');
  expect(request(invocation, BGI, samples)).toMatchObject({
    body: {
      influent: {
        bioassayId: 'b1',
        pairing: {
          pair_id: 'pair-1',
          role: 'influent',
          sample: { id: 's1', interval_end: 'end', interval_start: 'start' },
          coverage_basis: 'event window',
          flow_basis: 'metered',
        },
      },
      effluent: {
        bioassayId: 'b2',
        pairing: {
          pair_id: 'pair-1',
          role: 'effluent',
          sample: { id: 's2', interval_end: 'end', interval_start: 'start' },
        },
      },
    },
  });
});
