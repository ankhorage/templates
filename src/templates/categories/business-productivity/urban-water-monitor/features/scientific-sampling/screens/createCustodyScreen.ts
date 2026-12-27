import type { BindingExpression, EventBinding } from '@ankhorage/contracts';

import { CUSTODY_CHOICES } from '../constants/choices.js';
import type { FormField, RecordList, ScienceScreen, ScienceSection } from '../types/sampling.js';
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
import setState from '../utils/setState.js';
import stateRef from '../utils/stateRef.js';

const samples = createRecordList('sample');

const custodyFields: readonly FormField[] = [
  { name: 'action', label: 'Action', options: createChoiceOptions(CUSTODY_CHOICES) },
  { name: 'occurred_at', label: 'Time', placeholder: '2027-03-02T11:00+01:00' },
  { name: 'scanned_code', label: 'Code read from the container' },
  { name: 'from_party', label: 'From' },
  { name: 'to_party', label: 'To' },
  { name: 'notes', label: 'Notes', multiline: true },
];

/*** Follow one sample by its identifier and append to its chain of custody. */
export default function createCustodyScreen(): ScienceScreen {
  const history = createRecordList('custody_event', {
    'filter[sample_id]': stateRef('selected.sample'),
    sort: { kind: 'literal', value: 'occurred_at' },
  });
  return createScienceScreen({
    id: 'uwm-science-custody',
    title: 'Chain of custody',
    description: 'Every handover of a sample, oldest first. History is never changed.',
    lists: [samples],
    sections: [
      createSampleSelection(),
      createTableSection({
        id: 'custody',
        title: 'Custody history',
        list: { ...history, rows: createSelectedRows(history) },
        columns: {
          occurred_at: 'Time',
          action: 'Action',
          from_party: 'From',
          to_party: 'To',
          recorded_by: 'By',
        },
      }),
      createNoticeSection('custody', 'Add custody step', 'The step applies to the chosen sample.'),
      createScannerSection('custody', 'scanned_code', 'Scan container code'),
      createFormSection('custody', custodyFields),
      createSubmitSection({
        formId: 'custody',
        label: 'Save custody step',
        operation: 'custody_event.create',
        body: {
          ...createRequestBody('custody', custodyFields),
          sample_id: stateRef('selected.sample'),
        },
        refresh: [history],
      }),
    ],
  });
}

/*** Choose a sample by identifier; its history loader follows the choice, which survives saves. */
function createSampleSelection(): ScienceSection {
  const id = 'uwm-custody-sample';
  const events: readonly EventBinding[] = [
    setState('selected.sample', { capability: 'select.valueChange', path: 'payload.value' }),
  ];
  return {
    nodes: [
      {
        id,
        type: 'Select',
        props: { label: 'Sample identifier', placeholder: 'Select', options: [], searchable: true },
      },
    ],
    bindings: {
      [id]: {
        componentId: id,
        componentType: 'Select',
        props: {
          value: {
            value: {
              kind: 'fallback',
              value: stateRef('selected.sample'),
              fallback: { kind: 'literal', value: '' },
            },
          },
          options: { value: createRecordOptions(samples, 'qr_code') },
        },
        events: { valueChange: events },
      },
    },
  };
}

/*** Show only history of the chosen sample, also while a previous answer is still cached. */
function createSelectedRows(history: RecordList): BindingExpression {
  return {
    kind: 'filter',
    source: history.rows,
    rules: [{ path: 'sample_id', value: stateRef('selected.sample') }],
  };
}
