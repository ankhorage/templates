import { CONDITION_CHOICES } from '../constants/choices.js';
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

const deployments = createRecordList('deployment');
const retrievals = createRecordList('retrieval');
const locations = createRecordList('location');
const tasks = createRecordList('sampling_task');

const calibrationFields: readonly FormField[] = [
  { name: 'calibration.reference', label: 'Calibration reference or sampling rate source' },
  { name: 'calibration.calibrated_at', label: 'Calibration date', placeholder: '2027-02-20' },
  { name: 'calibration.notes', label: 'Calibration notes', multiline: true },
];

const deploymentFields: readonly FormField[] = [
  { name: 'sampler_code', label: 'Sampler ID' },
  { name: 'location_id', label: 'Site', options: createRecordOptions(locations, 'name') },
  { name: 'task_id', label: 'Sampling task', options: createRecordOptions(tasks, 'scheduled_for') },
  { name: 'deployed_at', label: 'Deployed at', placeholder: '2027-03-02T09:00+01:00' },
  { name: 'method', label: 'Sampler type and method', placeholder: 'POCIS, submerged in flow' },
  { name: 'deployed_by', label: 'Deployed by' },
  ...calibrationFields,
];

const retrievalFields: readonly FormField[] = [
  {
    name: 'deployment_id',
    label: 'Deployment',
    options: createRecordOptions(deployments, 'sampler_code'),
  },
  { name: 'retrieved_at', label: 'Retrieved at', placeholder: '2027-03-16T10:00+01:00' },
  { name: 'condition', label: 'Condition', options: createChoiceOptions(CONDITION_CHOICES) },
  { name: 'retrieved_by', label: 'Retrieved by' },
  { name: 'notes', label: 'Retrieval notes', multiline: true },
  ...calibrationFields,
];

/*** Deploy and retrieve passive samplers with identifier, site, times, method and calibration. */
export default function createSamplerScreen(): ScienceScreen {
  return createScienceScreen({
    id: 'uwm-science-passive',
    title: 'Passive samplers',
    description:
      'Deployment and retrieval of passive samplers. The site stays with the deployment.',
    lists: [locations, tasks],
    sections: [
      createNoticeSection('deployment', 'Deploy', 'Record the sampler at its site.'),
      createScannerSection('deployment', 'sampler_code', 'Scan sampler ID'),
      createFormSection('deployment', deploymentFields),
      createSubmitSection({
        formId: 'deployment',
        label: 'Save deployment',
        operation: 'deployment.create',
        body: createRequestBody('deployment', deploymentFields),
        refresh: [deployments],
      }),
      createTableSection({
        id: 'deployments',
        title: 'Deployments',
        list: deployments,
        columns: { sampler_code: 'Sampler', deployed_at: 'Deployed', method: 'Method' },
      }),
      createNoticeSection('retrieval', 'Retrieve', 'One retrieval closes one deployment.'),
      createFormSection('retrieval', retrievalFields),
      createSubmitSection({
        formId: 'retrieval',
        label: 'Save retrieval',
        operation: 'retrieval.create',
        body: createRequestBody('retrieval', retrievalFields),
        refresh: [retrievals],
      }),
      createTableSection({
        id: 'retrievals',
        title: 'Retrievals',
        list: retrievals,
        columns: { deployment_id: 'Deployment', retrieved_at: 'Retrieved', condition: 'Condition' },
      }),
    ],
  });
}
