import { BIOASSAY_RESULTS, LAB_RESULTS, QUALITY_STATUS_OPTIONS } from './constants/resultFields.js';
import type { LabList, LabSection } from './types/laboratory.js';
import createLabScreen from './utils/createLabScreen.js';
import createRecordForm from './utils/createRecordForm.js';
import createRecordTable from './utils/createRecordTable.js';

const QA_REVIEWS: LabList = { resource: 'qa_review', slot: 'uwmLab.qaReviews' };

/*** Create the screen that records QA/QC reviews without changing the reviewed results. */
export default function createQualityReviewScreen(): ReturnType<typeof createLabScreen> {
  return createLabScreen({
    id: 'lab-quality',
    title: 'Quality review',
    description:
      'The latest review states the current quality status. Reviewer and time are recorded as entered.',
    lists: [LAB_RESULTS, BIOASSAY_RESULTS, QA_REVIEWS],
    sections: [
      createRecordTable('lab-quality-table', QA_REVIEWS, [
        'subject_collection',
        'subject_id',
        'quality_status',
        'reference_basis',
        'reviewed_by',
        'reviewed_at',
        'notes',
      ]),
      createReviewForm('qa-lab-form', 'uwm_lab_results', 'Review a laboratory result', LAB_RESULTS),
      createReviewForm(
        'qa-bioassay-form',
        'uwm_bioassay_results',
        'Review a bioassay result',
        BIOASSAY_RESULTS,
      ),
    ],
  });
}

/*** Create the review form for the results of one collection. */
function createReviewForm(
  id: string,
  collection: string,
  title: string,
  results: LabList,
): LabSection {
  return createRecordForm({
    id,
    title,
    description: 'State the basis of the decision.',
    resource: 'qa_review',
    constants: { subject_collection: collection },
    fields: [
      {
        name: 'subject_id',
        label: 'Result',
        required: true,
        source: { ...results, labelField: 'source_record_id' },
      },
      {
        name: 'quality_status',
        label: 'Quality status',
        required: true,
        options: QUALITY_STATUS_OPTIONS,
      },
      { name: 'reference_basis', label: 'Basis of the decision', required: true },
      { name: 'reviewed_by', label: 'Reviewed by', required: true },
      { name: 'reviewed_at', label: 'Review date', kind: 'date', required: true },
      { name: 'notes', label: 'Notes' },
    ],
    reload: [QA_REVIEWS],
  });
}
