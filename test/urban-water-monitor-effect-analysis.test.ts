import { expect, test } from 'bun:test';

import {
  compareBgiBioassayMeasurements,
  compareBioassayEffectEstimates,
  predictCalibratedEffect,
  uwmEffectAnalysisRules,
} from '../src/index.js';
import type {
  UwmBgiBioassayMeasurement,
  UwmBioassayMeasurement,
  UwmCalibratedEffectModel,
} from '../src/index.js';

const sample = {
  id: 'sample-1',
  interval_end: '2026-01-01T10:00:00Z',
  interval_start: '2026-01-01T09:00:00Z',
} as const;

const model: UwmCalibratedEffectModel = {
  id: 'calibration-1',
  version: '2.0.0',
  assay_name: 'ER-alpha reporter',
  effect_endpoint: 'ER-alpha activation',
  method: 'OECD TG 455',
  input_name: 'response signal',
  input_unit: 'relative response',
  output_unit: 'relative effect',
  input_range: { maximum: 10, minimum: 0 },
  calibration: {
    provenance: 'https://example.test/calibration-1',
    relation: { intercept: 1, kind: 'linear', slope: 2 },
    reported_uncertainty: 0.3,
    uncertainty_basis: '95% interval',
  },
};

const bioassay = {
  id: 'bioassay-1',
  sample_id: sample.id,
  assay_name: model.assay_name,
  effect_endpoint: model.effect_endpoint,
  method: model.method,
  value_state: 'quantified',
  quality_status: 'accepted',
  value: 7,
  raw_value: '7.0',
  qualifier: 'reported',
  unit: model.output_unit,
  uncertainty: 0.2,
  source_record_id: 'laboratory-export-6',
  provenance: { laboratory: 'Example laboratory' },
} as const;

test('evaluates an explicit calibrated relation and preserves its provenance and uncertainty', () => {
  const result = predictCalibratedEffect({
    model,
    sample,
    input_value: 3,
    input_unit: 'relative response',
  });

  expect(result).toEqual({
    status: 'evaluable',
    estimate: {
      sample,
      model: {
        assay_name: 'ER-alpha reporter',
        calibration_provenance: 'https://example.test/calibration-1',
        effect_endpoint: 'ER-alpha activation',
        id: 'calibration-1',
        method: 'OECD TG 455',
        output_unit: 'relative effect',
        version: '2.0.0',
      },
      input_name: 'response signal',
      input_value: 3,
      input_unit: 'relative response',
      value: 7,
      uncertainty: 0.3,
      uncertainty_basis: '95% interval',
    },
  });
});

test('does not infer a calibration or evaluate outside its documented domain', () => {
  expect(
    predictCalibratedEffect({ sample, input_value: 3, input_unit: 'relative response' }),
  ).toEqual({
    status: 'not_evaluable',
    reasons: ['A calibrated model is required.'],
  });
  expect(
    predictCalibratedEffect({ model, sample, input_value: 11, input_unit: 'relative response' }),
  ).toMatchObject({
    status: 'not_evaluable',
    reasons: ['Input value is outside the documented calibration range.'],
  });
  expect(
    predictCalibratedEffect({
      model: withoutCalibration(model),
      sample,
      input_value: 3,
      input_unit: 'relative response',
    }),
  ).toMatchObject({ status: 'not_evaluable' });
});

test('rejects unversioned calibrations and source samples without valid identities and intervals', () => {
  expect(
    predictCalibratedEffect({
      model: { ...model, version: '' },
      sample,
      input_value: 3,
      input_unit: 'relative response',
    }),
  ).toMatchObject({ status: 'not_evaluable' });
  expect(
    predictCalibratedEffect({
      model,
      sample: { ...sample, id: ' ', interval_start: '2026-01-01T11:00:00Z' },
      input_value: 3,
      input_unit: 'relative response',
    }),
  ).toMatchObject({ status: 'not_evaluable' });
});

test('returns only fully compatible effect-model candidates and retains the actual record', () => {
  const prediction = predictCalibratedEffect({
    model,
    sample,
    input_value: 3,
    input_unit: 'relative response',
  });
  if (prediction.status !== 'evaluable') throw new Error('Expected a calibrated estimate.');
  const measurement: UwmBioassayMeasurement = { bioassay, sample };

  expect(
    compareBioassayEffectEstimates(measurement, [
      prediction.estimate,
      { ...prediction.estimate, sample: { ...sample, interval_end: '2026-01-01T11:00:00Z' } },
    ]),
  ).toEqual([{ measurement, estimate: prediction.estimate, difference: 0 }]);
  expect(
    compareBioassayEffectEstimates(
      { bioassay: { ...bioassay, value_state: 'non_detect' }, sample },
      [prediction.estimate],
    ),
  ).toEqual([]);
  const missingEvidenceSample = {
    id: '',
    interval_end: 'not-a-time',
    interval_start: 'not-a-time',
  };
  const missingEvidenceMeasurement: UwmBioassayMeasurement = {
    bioassay: { ...bioassay, sample_id: '' },
    sample: missingEvidenceSample,
  };
  expect(
    compareBioassayEffectEstimates(missingEvidenceMeasurement, [
      {
        ...prediction.estimate,
        model: { ...prediction.estimate.model, version: '' },
        sample: missingEvidenceSample,
      },
    ]),
  ).toEqual([]);
});

test('calculates a BGI effect difference only for one accepted paired measurement basis', () => {
  const { effluent, influent } = createBgiMeasurements();

  expect(compareBgiBioassayMeasurements(influent, effluent)).toEqual({
    influent,
    effluent,
    difference: -4,
    relative_difference: -4 / 7,
  });
  expect(
    compareBgiBioassayMeasurements(influent, {
      ...influent,
      bioassay: { ...influent.bioassay, value: 0 },
    }),
  ).toBeUndefined();
  expect(
    compareBgiBioassayMeasurements(influent, {
      ...effluent,
      pairing: { ...effluent.pairing, coverage_basis: 'partial composite' },
    }),
  ).toBeUndefined();
});

test('rejects paired BGI measurements with unordered source intervals', () => {
  const { effluent, influent } = createBgiMeasurements();
  expect(
    compareBgiBioassayMeasurements(
      {
        ...influent,
        pairing: {
          ...influent.pairing,
          sample: { ...influent.pairing.sample, interval_start: '2026-01-01T11:00:00Z' },
        },
      },
      {
        ...effluent,
        pairing: {
          ...effluent.pairing,
          sample: { ...effluent.pairing.sample, interval_start: '2026-01-01T11:00:00Z' },
        },
      },
    ),
  ).toBeUndefined();
});

test('publishes the effect rules for a host that loads authorized records', () => {
  expect(uwmEffectAnalysisRules).toEqual({
    compareBgiBioassayMeasurements,
    compareBioassayEffectEstimates,
    predictCalibratedEffect,
  });
});

function withoutCalibration(modelToCopy: UwmCalibratedEffectModel): UwmCalibratedEffectModel {
  const { calibration: _calibration, ...without } = modelToCopy;
  return without;
}

function createBgiMeasurements(): {
  readonly effluent: UwmBgiBioassayMeasurement;
  readonly influent: UwmBgiBioassayMeasurement;
} {
  const influent: UwmBgiBioassayMeasurement = {
    bioassay,
    pairing: {
      pair_id: 'swale-1',
      role: 'influent',
      sample,
      coverage_basis: 'complete 60-minute composite',
      flow_basis: 'flow-proportional',
    },
  };
  return {
    influent,
    effluent: {
      bioassay: { ...bioassay, id: 'bioassay-2', sample_id: 'sample-2', value: 3 },
      pairing: {
        ...influent.pairing,
        role: 'effluent',
        sample: { ...sample, id: 'sample-2' },
      },
    },
  };
}
