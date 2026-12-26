import { QUALITY_STATUSES, VALUE_STATES } from '../../constants/values.js';
import type { LabField, LabList } from '../types/laboratory.js';

export const SAMPLES: LabList = { resource: 'sample', slot: 'uwmLab.samples' };
export const POLLUTANTS: LabList = { resource: 'pollutant', slot: 'uwmLab.pollutants' };
export const LAB_RESULTS: LabList = { resource: 'lab_result', slot: 'uwmLab.labResults' };
export const BIOASSAY_RESULTS: LabList = {
  resource: 'bioassay_result',
  slot: 'uwmLab.bioassayResults',
};

/** Choices of the five value states, so below-limit, not measured and zero stay distinct. */
const VALUE_STATE_OPTIONS = VALUE_STATES.map((value) => ({
  value,
  label: value.replaceAll('_', ' '),
}));

export const QUALITY_STATUS_OPTIONS = QUALITY_STATUSES.map((value) => ({ value, label: value }));

export const SAMPLE_FIELD: LabField = {
  name: 'sample_id',
  label: 'Sample (QR or sample ID)',
  required: true,
  source: { ...SAMPLES, labelField: 'qr_code' },
};

export const POLLUTANT_FIELD: LabField = {
  name: 'pollutant_id',
  label: 'Substance',
  required: true,
  source: { ...POLLUTANTS, labelField: 'name' },
};

/** Inputs shared by chemical and effect-based results. */
export const RESULT_FIELDS: readonly LabField[] = [
  { name: 'value_state', label: 'Value state', required: true, options: VALUE_STATE_OPTIONS },
  { name: 'value', label: 'Numeric value, only when quantified', kind: 'number' },
  { name: 'raw_value', label: 'Value as reported' },
  { name: 'qualifier', label: 'Qualifier as reported' },
  { name: 'unit', label: 'Unit' },
  { name: 'lod', label: 'Limit of detection', kind: 'number' },
  { name: 'loq', label: 'Limit of quantification', kind: 'number' },
  { name: 'uncertainty', label: 'Uncertainty', kind: 'number' },
  { name: 'uncertainty_basis', label: 'Uncertainty basis' },
  { name: 'reference_basis', label: 'Reference basis as reported' },
  { name: 'method', label: 'Analytical method', required: true },
  { name: 'lab_name', label: 'Laboratory', required: true },
  { name: 'analysed_at', label: 'Analysis date', kind: 'date' },
  { name: 'reported_at', label: 'Report date', kind: 'date' },
  { name: 'ingested_at', label: 'Date of entry', kind: 'date', required: true },
  { name: 'source_record_id', label: 'Laboratory record ID' },
  { name: 'provenance', label: 'Source file or document', kind: 'provenance' },
  { name: 'supersedes_id', label: 'ID of the result this corrects' },
];
