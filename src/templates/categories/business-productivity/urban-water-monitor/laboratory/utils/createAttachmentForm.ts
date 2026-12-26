import type { LabList, LabSection } from '../types/laboratory.js';
import createRecordForm from './createRecordForm.js';

/***
 * Register an already stored source file for a result. It records a reference only: no published
 * binding stores the bytes of a picked file, so no upload is offered.
 */
export default function createAttachmentForm(
  id: string,
  collection: 'uwm_bioassay_results' | 'uwm_lab_results',
  results: LabList,
): LabSection {
  return createRecordForm({
    id,
    title: 'Source file reference',
    description: 'Link a file kept in your own storage. This app does not upload or copy it.',
    resource: 'media',
    constants: { subject_collection: collection },
    fields: [
      {
        name: 'subject_id',
        label: 'Result',
        required: true,
        source: { ...results, labelField: 'source_record_id' },
      },
      { name: 'uri', label: 'File address', required: true },
      { name: 'media_type', label: 'Media type, for example text/csv', required: true },
      { name: 'checksum', label: 'Checksum' },
      { name: 'recorded_by', label: 'Recorded by' },
      { name: 'captured_at', label: 'File date', kind: 'date', required: true },
      { name: 'ingested_at', label: 'Date of entry', kind: 'date', required: true },
    ],
    reload: [],
  });
}
