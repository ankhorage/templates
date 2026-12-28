import type {
  UwmCalibratedEffectModel,
  UwmEffectPredictionResult,
  UwmEffectSample,
} from './types/effectAnalysis.js';
import { isValidEffectSample } from './isValidEffectSample.js';

/***
 * Evaluate only a supplied, versioned empirical effect relation inside its documented input range.
 * It does not infer calibration, toxicity, thresholds, or substance-to-effect relationships.
 */
export function predictCalibratedEffect(input: {
  readonly model?: UwmCalibratedEffectModel;
  readonly sample?: UwmEffectSample;
  readonly input_value?: number;
  readonly input_unit?: string;
}): UwmEffectPredictionResult {
  const reasons = predictionReasons(input);
  if (reasons.length > 0) return { status: 'not_evaluable', reasons };
  const { model, sample, input_value: inputValue, input_unit: inputUnit } = input;
  if (
    model?.calibration?.relation === undefined ||
    model.calibration.reported_uncertainty === undefined ||
    sample === undefined ||
    inputValue === undefined ||
    inputUnit === undefined
  ) {
    return {
      status: 'not_evaluable',
      reasons: ['Calibration relation and provenance are required.'],
    };
  }
  const {
    relation,
    reported_uncertainty: uncertainty,
    uncertainty_basis: uncertaintyBasis,
  } = model.calibration;
  return {
    status: 'evaluable',
    estimate: {
      sample,
      model: {
        id: model.id,
        version: model.version,
        assay_name: model.assay_name,
        effect_endpoint: model.effect_endpoint,
        method: model.method,
        output_unit: model.output_unit,
        calibration_provenance: model.calibration.provenance,
      },
      input_name: model.input_name,
      input_value: inputValue,
      input_unit: inputUnit,
      value: relation.intercept + relation.slope * inputValue,
      ...(uncertainty === undefined ? {} : { uncertainty }),
      ...(uncertaintyBasis === undefined ? {} : { uncertainty_basis: uncertaintyBasis }),
    },
  };
}

/*** List every missing, invalid, or out-of-domain premise without supplying a fallback. */
function predictionReasons(input: {
  readonly model?: UwmCalibratedEffectModel;
  readonly sample?: UwmEffectSample;
  readonly input_value?: number;
  readonly input_unit?: string;
}): readonly string[] {
  const model = input.model;
  const reasons = [
    ...(model === undefined ? ['A calibrated model is required.'] : []),
    ...(input.sample === undefined ? ['A source sample and interval are required.'] : []),
    ...(input.input_value === undefined ? ['A calibrated input value is required.'] : []),
    ...(input.input_unit === undefined ? ['A calibrated input unit is required.'] : []),
  ];
  if (model === undefined || input.input_value === undefined || input.input_unit === undefined)
    return reasons;
  return [
    ...reasons,
    ...(hasCompleteModelIdentity(model)
      ? []
      : ['A complete calibrated model identity is required.']),
    ...(input.sample === undefined || isValidEffectSample(input.sample)
      ? []
      : ['A valid source sample identity and ordered interval are required.']),
    ...(input.input_unit.trim().length > 0 ? [] : ['A calibrated input unit is required.']),
    ...(input.input_unit !== model.input_unit
      ? ['Input units are not compatible with calibration.']
      : []),
    ...(!Number.isFinite(input.input_value) ? ['Input value must be finite.'] : []),
    ...(input.input_value < model.input_range.minimum ||
    input.input_value > model.input_range.maximum
      ? ['Input value is outside the documented calibration range.']
      : []),
    ...(model.calibration?.relation === undefined ? ['A calibration relation is required.'] : []),
    ...(model.calibration?.provenance === undefined ||
    model.calibration.provenance.trim().length === 0
      ? ['Calibration provenance is required.']
      : []),
    ...(model.calibration?.reported_uncertainty === undefined
      ? ['Reported calibration uncertainty is required.']
      : []),
    ...(!isFiniteModel(model) ? ['Calibration coefficients and range must be finite.'] : []),
  ];
}

/*** Require the scientific identity that makes a supplied calibration independently attributable. */
function hasCompleteModelIdentity(model: UwmCalibratedEffectModel): boolean {
  return [
    model.id,
    model.version,
    model.assay_name,
    model.effect_endpoint,
    model.method,
    model.input_name,
    model.input_unit,
    model.output_unit,
  ].every((value) => value.trim().length > 0);
}

/*** Reject malformed numeric calibration metadata instead of extrapolating from it. */
function isFiniteModel(model: UwmCalibratedEffectModel): boolean {
  const relation = model.calibration?.relation;
  return (
    Number.isFinite(model.input_range.minimum) &&
    Number.isFinite(model.input_range.maximum) &&
    model.input_range.minimum <= model.input_range.maximum &&
    (relation === undefined ||
      (Number.isFinite(relation.intercept) && Number.isFinite(relation.slope))) &&
    (model.calibration?.reported_uncertainty === undefined ||
      (Number.isFinite(model.calibration.reported_uncertainty) &&
        model.calibration.reported_uncertainty >= 0))
  );
}
