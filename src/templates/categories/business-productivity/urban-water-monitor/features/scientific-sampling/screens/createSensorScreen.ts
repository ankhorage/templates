import type { BindingExpression } from '@ankhorage/contracts';

import { VALUE_STATE_CHOICES } from '../constants/choices.js';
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
import literal from '../utils/literal.js';
import optionalStateRef from '../utils/optionalStateRef.js';
import stateRef from '../utils/stateRef.js';

const observations = createRecordList('environmental_observation', {
  'filter[method]': literal('continuous_sensor'),
});
const locations = createRecordList('location');
const datasets = createRecordList('source_dataset');

const readingFields: readonly FormField[] = [
  { name: 'location_id', label: 'Sensor station', options: createRecordOptions(locations, 'name') },
  { name: 'parameter', label: 'Parameter', placeholder: 'Conductivity' },
  { name: 'value_state', label: 'Value state', options: createChoiceOptions(VALUE_STATE_CHOICES) },
  { name: 'raw_value', label: 'Reading exactly as reported' },
  { name: 'unit', label: 'Unit' },
  { name: 'interval_start', label: 'Interval start', placeholder: '2027-03-02T09:00+01:00' },
  { name: 'interval_end', label: 'Interval end', placeholder: '2027-03-02T10:00+01:00' },
  { name: 'measured_at', label: 'Measurement time', placeholder: '2027-03-02T10:00+01:00' },
  {
    name: 'source_dataset_id',
    label: 'Source dataset',
    options: createRecordOptions(datasets, 'name'),
  },
  { name: 'source_record_id', label: 'Source record identifier' },
];

/*** Enter readings a continuous sensor actually reported for an interval; none are generated. */
export default function createSensorScreen(): ScienceScreen {
  return createScienceScreen({
    id: 'uwm-science-sensors',
    title: 'Continuous sensors',
    description: 'Readings reported by deployed sensors. No live feed is connected.',
    lists: [locations, datasets],
    sections: [
      createNoticeSection(
        'sensor',
        'Record a sensor reading',
        'Enter only what the sensor reported. A number is stored for quantified readings only.',
      ),
      createFormSection('sensor', readingFields),
      createSubmitSection({
        formId: 'sensor',
        label: 'Save reading',
        operation: 'environmental_observation.create',
        body: createReadingBody(),
        refresh: [observations],
      }),
      createTableSection({
        id: 'readings',
        title: 'Sensor readings',
        list: observations,
        columns: {
          parameter: 'Parameter',
          raw_value: 'Reading',
          unit: 'Unit',
          value_state: 'State',
          interval_start: 'From',
          interval_end: 'To',
        },
      }),
    ],
  });
}

/*** Add the fixed classification and the number that only a quantified reading may carry. */
function createReadingBody(): Readonly<Record<string, BindingExpression>> {
  return {
    ...createRequestBody('sensor', readingFields),
    evidence_class: literal('measured'),
    method: literal('continuous_sensor'),
    value: {
      kind: 'lookup',
      source: stateRef('forms.sensor.value_state'),
      cases: [
        {
          key: 'quantified',
          value: {
            kind: 'transform',
            value: optionalStateRef('forms.sensor.raw_value'),
            transforms: ['number'],
          },
        },
      ],
      fallback: stateRef('absent'),
    },
  };
}
