import {
  BIOASSAY_RESULTS,
  RESULT_FIELDS,
  SAMPLE_FIELD,
  SAMPLES,
} from './constants/resultFields.js';
import createEffectSection from '../science/createEffectSection.js';
import type { LabList } from './types/laboratory.js';
import createAttachmentForm from './utils/createAttachmentForm.js';
import createDownloadSection from './utils/createDownloadSection.js';
import createLabScreen from './utils/createLabScreen.js';
import createRecordForm from './utils/createRecordForm.js';
import createRecordTable from './utils/createRecordTable.js';

const FILES: LabList = {
  resource: 'media',
  slot: 'uwmLab.bioassayFiles',
  filters: { subject_collection: 'uwm_bioassay_results' },
};
const ESTIMATES: LabList = { resource: 'model_estimate', slot: 'uwmLab.modelEstimates' };

/*** Create the screen for effect-based bioassays, recorded independently of chemical results. */
export default function createBioassayScreen(): ReturnType<typeof createLabScreen> {
  const effect = createEffectSection();
  return createLabScreen({
    id: 'lab-bioassays',
    title: 'Effect-based bioassays',
    description:
      'A bioassay reports an effect of the whole sample. It does not identify or quantify a substance.',
    lists: [SAMPLES, BIOASSAY_RESULTS, ESTIMATES, FILES],
    sections: [
      createRecordTable('lab-bioassays-table', BIOASSAY_RESULTS, [
        'id',
        'sample_id',
        'assay_name',
        'effect_endpoint',
        'value_state',
        'value',
        'raw_value',
        'unit',
        'uncertainty',
        'method',
        'lab_name',
        'quality_status',
      ]),
      createRecordTable('lab-effect-estimates-table', ESTIMATES, [
        'id',
        'model_name',
        'model_version',
        'parameter',
        'value',
        'unit',
        'uncertainty',
        'uncertainty_basis',
        'interval_start',
        'interval_end',
      ]),
      createRecordForm({
        id: 'bioassay-form',
        title: 'Add a bioassay result',
        description: 'Leave a field empty when the laboratory did not report it.',
        resource: 'bioassay_result',
        fields: [
          SAMPLE_FIELD,
          { name: 'assay_name', label: 'Assay', required: true },
          { name: 'effect_endpoint', label: 'Effect endpoint', required: true },
          ...RESULT_FIELDS,
        ],
        reload: [BIOASSAY_RESULTS],
      }),
      createAttachmentForm(
        'bioassay-attachment-form',
        'uwm_bioassay_results',
        BIOASSAY_RESULTS,
        FILES,
      ),
      createDownloadSection('bioassay-files', FILES),
      {
        node: { id: 'lab-effect-science', type: 'View', children: [...effect.nodes] },
        bindings: effect.bindings,
      },
    ],
  });
}
