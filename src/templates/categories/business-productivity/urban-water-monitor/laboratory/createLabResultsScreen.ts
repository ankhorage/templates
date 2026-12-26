import {
  LAB_RESULTS,
  POLLUTANT_FIELD,
  POLLUTANTS,
  RESULT_FIELDS,
  SAMPLE_FIELD,
  SAMPLES,
} from './constants/resultFields.js';
import type { LabList } from './types/laboratory.js';
import createAttachmentForm from './utils/createAttachmentForm.js';
import createDownloadSection from './utils/createDownloadSection.js';
import createImportForm from './utils/createImportForm.js';
import createLabScreen from './utils/createLabScreen.js';
import createRecordForm from './utils/createRecordForm.js';
import createRecordTable from './utils/createRecordTable.js';

const FILES: LabList = {
  resource: 'media',
  slot: 'uwmLab.labFiles',
  filters: { subject_collection: 'uwm_lab_results' },
};

/*** Create the screen for chemical laboratory results, their import and their source files. */
export default function createLabResultsScreen(): ReturnType<typeof createLabScreen> {
  return createLabScreen({
    id: 'lab-results',
    title: 'Laboratory results',
    description:
      'Results are kept as reported and are never overwritten. Import a spreadsheet or enter one result.',
    lists: [SAMPLES, POLLUTANTS, LAB_RESULTS, FILES],
    sections: [
      createRecordTable('lab-results-table', LAB_RESULTS, [
        'sample_id',
        'pollutant_id',
        'value_state',
        'value',
        'raw_value',
        'qualifier',
        'unit',
        'lod',
        'loq',
        'uncertainty',
        'method',
        'lab_name',
        'analysed_at',
        'quality_status',
      ]),
      createImportForm(LAB_RESULTS),
      createRecordForm({
        id: 'lab-result-form',
        title: 'Add a laboratory result',
        description: 'Leave a field empty when the laboratory did not report it.',
        resource: 'lab_result',
        fields: [SAMPLE_FIELD, POLLUTANT_FIELD, ...RESULT_FIELDS],
        reload: [LAB_RESULTS],
      }),
      createAttachmentForm('lab-attachment-form', 'uwm_lab_results', LAB_RESULTS, FILES),
      createDownloadSection('lab-files', FILES),
    ],
  });
}
