import { QC_CHOICES, SAMPLE_KIND_CHOICES } from '../constants/choices.js';
import type { FormField, ScienceScreen } from '../types/sampling.js';
import createChoiceOptions from '../utils/createChoiceOptions.js';
import createFormSection from '../utils/createFormSection.js';
import createNoticeSection from '../utils/createNoticeSection.js';
import createRecordList from '../utils/createRecordList.js';
import createRecordOptions from '../utils/createRecordOptions.js';
import createRequestBody from '../utils/createRequestBody.js';
import createScannerSection from '../utils/createScannerSection.js';
import createScienceScreen from '../utils/createScienceScreen.js';
import createSubmitSection from '../utils/createSubmitSection.js';
import createTableSection from '../utils/createTableSection.js';

const samples = createRecordList('sample');
const tasks = createRecordList('sampling_task');
const locations = createRecordList('location');
const events = createRecordList('event');
const deployments = createRecordList('deployment');

const sourceFields: readonly FormField[] = [
  { name: 'task_id', label: 'Sampling task', options: createRecordOptions(tasks, 'scheduled_for') },
  { name: 'location_id', label: 'Site', options: createRecordOptions(locations, 'name') },
  { name: 'event_id', label: 'Event', options: createRecordOptions(events, 'started_at') },
  { name: 'qr_code', label: 'Sample identifier (QR code text)' },
  { name: 'source_id', label: 'Source system identifier' },
  { name: 'matrix', label: 'Matrix', placeholder: 'Surface water, runoff, wastewater' },
  { name: 'method', label: 'Method description', placeholder: '24 h flow-proportional composite' },
  { name: 'qc_type', label: 'Quality control', options: createChoiceOptions(QC_CHOICES) },
  {
    name: 'duplicate_of_sample_id',
    label: 'Duplicate of',
    options: createRecordOptions(samples, 'qr_code'),
  },
];

const timingFields: readonly FormField[] = [
  { name: 'sample_kind', label: 'Sample kind', options: createChoiceOptions(SAMPLE_KIND_CHOICES) },
  { name: 'collected_at', label: 'Grab: collected at', placeholder: '2027-03-02T09:15+01:00' },
  {
    name: 'interval_start',
    label: 'Composite: interval start',
    placeholder: '2027-03-02T09:00+01:00',
  },
  { name: 'interval_end', label: 'Composite: interval end', placeholder: '2027-03-03T09:00+01:00' },
  {
    name: 'deployment_id',
    label: 'Passive: sampler deployment',
    options: createRecordOptions(deployments, 'sampler_code'),
  },
  { name: 'collected_by', label: 'Collected by' },
];

/*** Register a physical sample with its identifier, method, time or interval and source context. */
export default function createSampleScreen(): ScienceScreen {
  const fields = [...sourceFields, ...timingFields];
  return createScienceScreen({
    id: 'uwm-science-samples',
    title: 'Samples',
    description: 'Record grab, composite and passive samples with their source context.',
    lists: [tasks, locations, events, deployments],
    sections: [
      createNoticeSection(
        'sample',
        'Register a sample',
        'Scan the code on the container or type it. A grab sample needs its collection time, a composite its interval and a passive sample its deployment.',
      ),
      createScannerSection('sample', 'qr_code', 'Scan sample code'),
      createFormSection('sample', fields),
      createSubmitSection({
        formId: 'sample',
        label: 'Save sample',
        operation: 'sample.create',
        body: createRequestBody('sample', fields),
        refresh: [samples],
      }),
      createTableSection({
        id: 'samples',
        title: 'Registered samples',
        list: samples,
        columns: {
          qr_code: 'Identifier',
          sample_kind: 'Kind',
          method: 'Method',
          collected_at: 'Collected',
          interval_start: 'From',
          interval_end: 'To',
        },
      }),
    ],
  });
}
