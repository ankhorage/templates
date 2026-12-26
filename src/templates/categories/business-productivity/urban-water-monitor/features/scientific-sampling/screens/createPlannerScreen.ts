import { TASK_STATUS_CHOICES, METHOD_CHOICES } from '../constants/choices.js';
import type { FormField, ScienceScreen } from '../types/sampling.js';
import createChoiceOptions from '../utils/createChoiceOptions.js';
import createFormSection from '../utils/createFormSection.js';
import createNoticeSection from '../utils/createNoticeSection.js';
import createRecordList from '../utils/createRecordList.js';
import createRecordOptions from '../utils/createRecordOptions.js';
import createRequestBody from '../utils/createRequestBody.js';
import createScienceScreen from '../utils/createScienceScreen.js';
import createSubmitSection from '../utils/createSubmitSection.js';
import createTableSection from '../utils/createTableSection.js';
import setState from '../utils/setState.js';
import stateRef from '../utils/stateRef.js';

const campaigns = createRecordList('campaign');
const tasks = createRecordList('sampling_task');
const locations = createRecordList('location');
const events = createRecordList('event');

const campaignFields: readonly FormField[] = [
  { name: 'name', label: 'Campaign name' },
  { name: 'objective', label: 'Objective', multiline: true },
  { name: 'starts_at', label: 'Start', placeholder: '2027-03-01T08:00+01:00' },
  { name: 'ends_at', label: 'End', placeholder: '2027-03-31T18:00+02:00' },
];

const assignmentFields: readonly FormField[] = [
  { name: 'assignee', label: 'Assigned team or person' },
  { name: 'method', label: 'Method', options: createChoiceOptions(METHOD_CHOICES) },
  { name: 'scheduled_for', label: 'Scheduled time', placeholder: '2027-03-02T09:00+01:00' },
  { name: 'event_id', label: 'Event', options: createRecordOptions(events, 'started_at') },
  { name: 'status', label: 'Status', options: createChoiceOptions(TASK_STATUS_CHOICES) },
  { name: 'status_reason', label: 'Reason for no sample or cancellation' },
];

const taskFields: readonly FormField[] = [
  { name: 'campaign_id', label: 'Campaign', options: createRecordOptions(campaigns, 'name') },
  { name: 'location_id', label: 'Site', options: createRecordOptions(locations, 'name') },
  ...assignmentFields,
];

/*** Plan campaigns and their sampling tasks by site, event, team and method. */
export default function createPlannerScreen(): ScienceScreen {
  return createScienceScreen({
    id: 'uwm-science-planner',
    title: 'Sampling planner',
    description: 'Plan scientific campaigns and sampling tasks. Community campaigns are separate.',
    lists: [locations, events],
    sections: [
      createNoticeSection('campaign', 'New campaign', 'A campaign groups sampling tasks.'),
      createFormSection('campaign', campaignFields),
      createSubmitSection({
        formId: 'campaign',
        label: 'Create campaign',
        operation: 'campaign.create',
        body: createRequestBody('campaign', campaignFields),
        refresh: [campaigns],
      }),
      createTableSection({
        id: 'campaigns',
        title: 'Campaigns',
        list: campaigns,
        columns: { name: 'Campaign', status: 'Status', starts_at: 'Start', ends_at: 'End' },
      }),
      createNoticeSection('task', 'New sampling task', 'Choose campaign, site and method.'),
      createFormSection('task', taskFields),
      createSubmitSection({
        formId: 'task',
        label: 'Plan task',
        operation: 'sampling_task.create',
        body: createRequestBody('task', taskFields),
        refresh: [tasks],
      }),
      createTableSection({
        id: 'tasks',
        title: 'Sampling tasks',
        list: tasks,
        columns: {
          scheduled_for: 'Scheduled',
          assignee: 'Team',
          method: 'Method',
          status: 'Status',
        },
        onActivate: [
          setState('selected.task', { capability: 'dataTable.rowActivate', path: 'payload.rowId' }),
        ],
      }),
      createNoticeSection(
        'assignment',
        'Update the selected task',
        'Activate a task row, then enter only what changes.',
      ),
      createFormSection('assignment', assignmentFields),
      createSubmitSection({
        formId: 'assignment',
        label: 'Update task',
        operation: 'sampling_task.update',
        body: createRequestBody('assignment', assignmentFields),
        recordId: stateRef('selected.task'),
        refresh: [tasks],
      }),
    ],
  });
}
