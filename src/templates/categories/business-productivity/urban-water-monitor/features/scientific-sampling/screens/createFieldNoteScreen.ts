import type { BindingExpression } from '@ankhorage/contracts';

import { SUBJECT_CHOICES } from '../constants/choices.js';
import type { FormField, RecordList, ScienceScreen } from '../types/sampling.js';
import createChoiceOptions from '../utils/createChoiceOptions.js';
import createFormSection from '../utils/createFormSection.js';
import createNoticeSection from '../utils/createNoticeSection.js';
import createRecordList from '../utils/createRecordList.js';
import createRecordOptions from '../utils/createRecordOptions.js';
import createRequestBody from '../utils/createRequestBody.js';
import createScienceScreen from '../utils/createScienceScreen.js';
import createSubmitSection from '../utils/createSubmitSection.js';
import createTableSection from '../utils/createTableSection.js';
import createUploadSection from '../utils/createUploadSection.js';
import literal from '../utils/literal.js';
import optionalStateRef from '../utils/optionalStateRef.js';
import stateRef from '../utils/stateRef.js';

const notes = createRecordList('field_observation');
const media = createRecordList('media');
const locations = createRecordList('location');
const events = createRecordList('event');
const tasks = createRecordList('sampling_task');

/** Records a photo reference can describe, with the field that names each one. */
const subjects: readonly (readonly [keyof typeof SUBJECT_CHOICES, RecordList, string])[] = [
  ['uwm_field_observations', notes, 'description'],
  ['uwm_samples', createRecordList('sample'), 'qr_code'],
  ['uwm_passive_sampler_deployments', createRecordList('deployment'), 'sampler_code'],
  ['uwm_passive_sampler_retrievals', createRecordList('retrieval'), 'retrieved_at'],
  ['uwm_custody_events', createRecordList('custody_event'), 'occurred_at'],
];

const noteFields: readonly FormField[] = [
  { name: 'location_id', label: 'Site', options: createRecordOptions(locations, 'name') },
  { name: 'event_id', label: 'Event', options: createRecordOptions(events, 'started_at') },
  { name: 'task_id', label: 'Sampling task', options: createRecordOptions(tasks, 'scheduled_for') },
  { name: 'observed_at', label: 'Observed at', placeholder: '2027-03-02T09:30+01:00' },
  { name: 'description', label: 'Field note', multiline: true },
];

const photoFields: readonly FormField[] = [
  { name: 'subject_collection', label: 'About', options: createChoiceOptions(SUBJECT_CHOICES) },
  { name: 'subject_id', label: 'Record', options: createSubjectOptions() },
  { name: 'captured_at', label: 'Captured at', placeholder: '2027-03-02T09:31+01:00' },
];

/*** Write field notes and link privately stored photos and files to their records. */
export default function createFieldNoteScreen(): ScienceScreen {
  return createScienceScreen({
    id: 'uwm-science-field-notes',
    title: 'Field notes',
    description: 'Observations at a site, linked to an event or sampling task.',
    lists: [locations, events, tasks, ...subjects.map(([, list]) => list)],
    sections: [
      createNoticeSection('note', 'New field note', 'A note is an observation, not a measurement.'),
      createFormSection('note', noteFields),
      createSubmitSection({
        formId: 'note',
        label: 'Save field note',
        operation: 'field_observation.create',
        body: createRequestBody('note', noteFields),
        refresh: [notes],
      }),
      createTableSection({
        id: 'notes',
        title: 'Field notes',
        list: notes,
        columns: { observed_at: 'Observed', recorded_by: 'By', description: 'Note' },
      }),
      createNoticeSection(
        'photo',
        'Photos and files',
        'Choose a photo or file up to 10 MB, then save it for one record.',
      ),
      createUploadSection('photo'),
      createFormSection('photo', photoFields),
      createSubmitSection({
        formId: 'photo',
        label: 'Save photo or file',
        operation: 'media.create',
        body: {
          ...createRequestBody('photo', photoFields),
          uri: optionalStateRef('forms.photo.uri'),
          media_type: optionalStateRef('forms.photo.media_type'),
          checksum: optionalStateRef('forms.photo.checksum'),
        },
        refresh: [media],
      }),
      createTableSection({
        id: 'photos',
        title: 'Saved photos and files',
        list: media,
        columns: { captured_at: 'Captured', subject_collection: 'About', media_type: 'Type' },
      }),
    ],
  });
}

/*** Offer the records of the chosen subject collection. */
function createSubjectOptions(): BindingExpression {
  return {
    kind: 'lookup',
    source: stateRef('forms.photo.subject_collection'),
    cases: subjects.map(([key, list, label]) => ({
      key,
      value: createRecordOptions(list, label),
    })),
    fallback: literal([]),
  };
}
