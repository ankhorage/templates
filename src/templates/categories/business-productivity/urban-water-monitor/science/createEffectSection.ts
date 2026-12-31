import type { BindingExpression } from '@ankhorage/contracts';

import type { ScienceAction, ScienceField, ScienceSection } from '../types/scienceWorkflows.js';
import createScienceForm from './createScienceForm.js';
import { readScienceInput as input } from './readScienceInput.js';

const SAMPLE = { resource: 'sample', result: 'uwmLab.samples', labelField: 'qr_code' };
const BIOASSAY = {
  resource: 'bioassay_result',
  result: 'uwmLab.bioassayResults',
  labelField: 'id',
};
const ESTIMATE = { resource: 'model_estimate', result: 'uwmLab.modelEstimates', labelField: 'id' };

const FIELDS: readonly ScienceField[] = [
  { name: 'effect.sampleId', label: 'Source sample', source: SAMPLE },
  { name: 'effect.modelId', label: 'Calibrated model name or ID' },
  { name: 'effect.modelVersion', label: 'Model version' },
  { name: 'effect.assayName', label: 'Assay name' },
  { name: 'effect.endpoint', label: 'Effect endpoint' },
  { name: 'effect.method', label: 'Calibration method' },
  { name: 'effect.inputName', label: 'Input variable' },
  { name: 'effect.inputUnit', label: 'Input unit' },
  { name: 'effect.outputUnit', label: 'Effect output unit' },
  { name: 'effect.inputMinimum', label: 'Calibration domain minimum' },
  { name: 'effect.inputMaximum', label: 'Calibration domain maximum' },
  { name: 'effect.calibrationProvenance', label: 'Calibration data and source reference' },
  { name: 'effect.intercept', label: 'Calibrated linear intercept' },
  { name: 'effect.slope', label: 'Calibrated linear slope' },
  { name: 'effect.uncertainty', label: 'Reported calibration uncertainty' },
  { name: 'effect.uncertaintyBasis', label: 'Uncertainty basis' },
  { name: 'effect.inputValue', label: 'Observed model input value' },
  { name: 'effect.bioassayId', label: 'Measured bioassay result', source: BIOASSAY },
  { name: 'effect.estimateId', label: 'Stored model estimate', source: ESTIMATE },
];

/*** Compose calibrated prediction and measured-versus-model comparison in the bioassay workflow. */
export default function createEffectSection(): ScienceSection {
  const predictionRequired = FIELDS.slice(0, 17).map(({ name }) => name);
  const actions: readonly ScienceAction[] = [
    {
      id: 'uwm-effect-predict',
      label: 'Predict calibrated effect',
      operation: 'projects.uwm.effects.predict',
      result: 'uwmScience.effect.predicted',
      body: predictionBody(false),
      required: predictionRequired,
      outputs: [
        { label: 'Status', path: 'status' },
        { label: 'Predicted effect', path: 'estimate.value' },
        { label: 'Effect unit', path: 'estimate.model.output_unit' },
        { label: 'Reported uncertainty', path: 'estimate.uncertainty' },
        { label: 'Uncertainty basis', path: 'estimate.uncertainty_basis' },
        { label: 'Sample ID', path: 'estimate.sample.id' },
        { label: 'Sample interval start', path: 'estimate.sample.interval_start' },
        { label: 'Sample interval end', path: 'estimate.sample.interval_end' },
        { label: 'Calibration provenance', path: 'estimate.model.calibration_provenance' },
        { label: 'Model ID', path: 'estimate.model.id' },
        { label: 'Model version', path: 'estimate.model.version' },
      ],
      details: [{ label: 'Not evaluable reasons', path: 'reasons' }],
    },
    {
      id: 'uwm-effect-save',
      label: 'Predict and save model estimate',
      operation: 'projects.uwm.effects.predict',
      result: 'uwmScience.effect.saved',
      body: predictionBody(true),
      required: predictionRequired,
      outputs: [
        { label: 'Result status', path: 'result.status' },
        { label: 'Predicted effect', path: 'result.estimate.value' },
        { label: 'Persistence status', path: 'persistence.status' },
      ],
      details: [{ label: 'Not evaluable reasons when no estimate is saved', path: 'reasons' }],
      refresh: {
        capability: 'api.urban-water-monitor.model_estimate.list',
        result: 'uwmLab.modelEstimates',
      },
    },
    {
      id: 'uwm-effect-compare',
      label: 'Compare measured bioassay and stored model',
      operation: 'projects.uwm.effects.compare',
      result: 'uwmScience.effect.compared',
      body: input.object({
        bioassayId: input.text('effect.bioassayId'),
        sampleId: input.text('effect.sampleId'),
        estimateIds: input.array([input.text('effect.estimateId')]),
      }),
      required: ['effect.bioassayId', 'effect.sampleId', 'effect.estimateId'],
      outputs: [
        { label: 'Measured minus modelled', path: '0.difference' },
        { label: 'Measured unit', path: '0.measurement.bioassay.unit' },
        { label: 'Measured result ID', path: '0.measurement.bioassay.id' },
        { label: 'Model version', path: '0.estimate.model.version' },
      ],
    },
  ];
  return createScienceForm({
    id: 'uwm-science-effect',
    title: 'Calibrated effect prediction and comparison',
    note: 'Choose a visible sample and enter the documented calibration. A prediction is a model estimate, never a measured bioassay or health outcome. Compare only to a separately selected stored estimate. Check the selected bioassay’s sample ID and the stored model version in the tables above. If no comparison is returned, the selected measurement and model are not comparable. Last returned results must be recalculated after input changes.',
    fields: FIELDS,
    actions,
  });
}

/*** Preserve model identity, calibration data, domain and source sample in the host request. */
function predictionBody(persist: boolean): BindingExpression {
  return input.object({
    sampleId: input.text('effect.sampleId'),
    inputValue: input.number('effect.inputValue'),
    inputUnit: input.text('effect.inputUnit'),
    assumptions: input.object({
      id: input.text('effect.modelId'),
      version: input.text('effect.modelVersion'),
      assay_name: input.text('effect.assayName'),
      effect_endpoint: input.text('effect.endpoint'),
      method: input.text('effect.method'),
      input_name: input.text('effect.inputName'),
      input_unit: input.text('effect.inputUnit'),
      output_unit: input.text('effect.outputUnit'),
      input_range: input.object({
        minimum: input.number('effect.inputMinimum'),
        maximum: input.number('effect.inputMaximum'),
      }),
      calibration: input.object({
        provenance: input.text('effect.calibrationProvenance'),
        relation: input.object({
          kind: input.literal('linear'),
          intercept: input.number('effect.intercept'),
          slope: input.number('effect.slope'),
        }),
        reported_uncertainty: input.number('effect.uncertainty'),
        uncertainty_basis: input.text('effect.uncertaintyBasis'),
      }),
    }),
    ...(persist ? { persist: input.literal(true) } : {}),
  });
}
