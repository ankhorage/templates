import {
  LAB_RESULTS,
  POLLUTANT_FIELD,
  POLLUTANTS,
  RESULT_FIELDS,
  SAMPLE_FIELD,
  SAMPLES,
} from './constants/resultFields.js';
import createAttachmentForm from './utils/createAttachmentForm.js';
import createLabScreen from './utils/createLabScreen.js';
import createRecordForm from './utils/createRecordForm.js';
import createRecordTable from './utils/createRecordTable.js';

/*** Create the screen for chemical laboratory results and their source file references. */
export default function createLabResultsScreen(): ReturnType<typeof createLabScreen> {
  return createLabScreen({
    id: 'lab-results',
    title: 'Laboratory results',
    description:
      'Results are kept as reported and are never overwritten. Spreadsheet import is not available; enter results one by one.',
    lists: [SAMPLES, POLLUTANTS, LAB_RESULTS],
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
      createRecordForm({
        id: 'lab-result-form',
        title: 'Add a laboratory result',
        description: 'Leave a field empty when the laboratory did not report it.',
        resource: 'lab_result',
        fields: [SAMPLE_FIELD, POLLUTANT_FIELD, ...RESULT_FIELDS],
        reload: [LAB_RESULTS],
      }),
      createAttachmentForm('lab-attachment-form', 'uwm_lab_results', LAB_RESULTS),
    ],
  });
}
