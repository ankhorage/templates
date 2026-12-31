import { createHeadingNode } from '../../../../../../internal/createHeadingNode.js';
import { createNavigateBinding } from '../../../../../../internal/createNavigateBinding.js';
import { createPrimaryActionNode } from '../../../../../../internal/createPrimaryActionNode.js';
import { createTextNode } from '../../../../../../internal/createTextNode.js';
import createScenarioSection from '../../science/createScenarioSection.js';
import { UWM_EVENT_OPERATIONS, UWM_EVENT_ROUTES } from '../constants/eventMonitoring.js';
import type { UwmFeatureScreen } from '../types/screens.js';
import createComparisonSection from '../utils/createComparisonSection.js';
import createRecordList from '../utils/createRecordList.js';
import createSelectedEventCard from '../utils/createSelectedEventCard.js';
import describeFields from '../utils/describeFields.js';
import evidenceLabel from '../utils/evidenceLabel.js';
import idOrNone from '../utils/idOrNone.js';
import literal from '../utils/literal.js';
import loadRecords from '../utils/loadRecords.js';
import loadSelectedEvent from '../utils/loadSelectedEvent.js';
import recordField from '../utils/recordField.js';
import selectedEventField from '../utils/selectedEventField.js';

const VALUE_DESCRIPTION = [
  ['State', 'value_state'],
  ['Reported', 'raw_value'],
  ['Unit', 'unit'],
  ['Uncertainty', 'uncertainty'],
  ['Quality', 'quality_status'],
  ['Method', 'method'],
] as const;

/*** Create the scientific results, with measurements kept apart from model results. */
export default function createUwmEventResultsScreen(): UwmFeatureScreen {
  const event = createSelectedEventCard('uwm-event-results-summary');
  const measurements = createRecordList({
    id: 'uwm-event-measurements',
    capability: UWM_EVENT_OPERATIONS.observations,
    result: 'uwmEvents.measurements',
    empty: 'Missing evidence: no measurement or observation is stored for the event location.',
    title: recordField('parameter'),
    eyebrow: evidenceLabel(recordField('evidence_class')),
    description: describeFields([
      ['Measured', 'measured_at'],
      ['Interval start', 'interval_start'],
      ['Interval end', 'interval_end'],
      ...VALUE_DESCRIPTION,
    ]),
  });
  const samples = createRecordList({
    id: 'uwm-event-result-samples',
    capability: UWM_EVENT_OPERATIONS.samples,
    result: 'uwmEvents.samples',
    empty: 'Missing evidence: no sample is linked to this event.',
    title: recordField('qr_code'),
    eyebrow: recordField('sample_kind'),
    description: describeFields([['Collected', 'collected_at']]),
    actions: [
      {
        id: 'uwm-event-show-lab',
        label: 'Show laboratory results',
        events: [
          {
            target: {
              capability: 'state.set',
              input: { path: literal('uwmEvents.sampleId'), value: recordField('id') },
            },
          },
        ],
      },
    ],
  });
  const labResults = createRecordList({
    id: 'uwm-event-lab-results',
    capability: UWM_EVENT_OPERATIONS.labResults,
    result: 'uwmEvents.labResults',
    empty: 'No laboratory result to show. Choose a linked sample; a missing result is not a zero.',
    title: recordField('lab_name'),
    eyebrow: literal('Laboratory result'),
    description: describeFields(VALUE_DESCRIPTION),
  });
  const estimates = createRecordList({
    id: 'uwm-event-estimates',
    capability: UWM_EVENT_OPERATIONS.estimates,
    result: 'uwmEvents.estimates',
    empty: 'No scenario or model result is stored for this event.',
    title: recordField('parameter'),
    eyebrow: literal('Scenario / model result · not a measurement'),
    description: describeFields([
      ['Value', 'value'],
      ['Unit', 'unit'],
      ['Uncertainty', 'uncertainty'],
      ['Model', 'model_name'],
      ['Version', 'model_version'],
      ['Interval start', 'interval_start'],
      ['Interval end', 'interval_end'],
    ]),
  });
  const comparison = createComparisonSection();
  const scenarios = createScenarioSection();
  return {
    screen: {
      id: 'monitoring-event-results',
      name: 'Scientific results',
      title: 'Scientific results',
      description: 'Measurements, laboratory results and model results of one event.',
      dataLoaders: [
        loadSelectedEvent(),
        loadRecords(UWM_EVENT_OPERATIONS.observations, 'uwmEvents.measurements', {
          'filter[location_id]': idOrNone(selectedEventField('location_id')),
          'filter[measured_at][gte]': selectedEventField('started_at'),
          'filter[measured_at][lte]': selectedEventField('ended_at'),
          sort: literal('-measured_at'),
        }),
        loadRecords(UWM_EVENT_OPERATIONS.samples, 'uwmEvents.samples', {
          'filter[event_id]': idOrNone(selectedEventField('id')),
        }),
        loadRecords(UWM_EVENT_OPERATIONS.labResults, 'uwmEvents.labResults', {
          'filter[sample_id]': idOrNone({ capability: 'state.uwmEvents', path: 'sampleId' }),
        }),
        loadRecords(UWM_EVENT_OPERATIONS.estimates, 'uwmEvents.estimates', {
          'filter[event_id]': idOrNone(selectedEventField('id')),
        }),
      ],
      root: {
        id: 'uwm-event-results-root',
        type: 'Screen',
        props: { width: 'default', scroll: true },
        children: [
          createHeadingNode('uwm-event-results-title', 'Scientific results', 1),
          event.node,
          createTextNode(
            'uwm-event-results-note',
            'Compare measured values with model results only for the same parameter, unit and interval. No compliance or safety status is derived.',
            'bodySmall',
          ),
          createHeadingNode('uwm-event-measurements-title', 'Measurements in the event window'),
          createTextNode(
            'uwm-event-measurements-note',
            'Only records at the event location from the recorded event start through end are listed. An event without an end has no inferred window.',
            'bodySmall',
          ),
          measurements.node,
          createHeadingNode('uwm-event-result-samples-title', 'Samples of this event'),
          samples.node,
          createHeadingNode('uwm-event-lab-title', 'Laboratory results of the chosen sample'),
          labResults.node,
          createHeadingNode('uwm-event-estimates-title', 'Scenario and model results'),
          estimates.node,
          ...scenarios.nodes,
          ...comparison.nodes,
          createPrimaryActionNode('uwm-event-results-back', 'Back to event evidence'),
        ],
      },
    },
    dataBindings: {
      ...event.dataBindings,
      ...measurements.dataBindings,
      ...samples.dataBindings,
      ...labResults.dataBindings,
      ...estimates.dataBindings,
      ...scenarios.bindings,
      ...comparison.dataBindings,
      'uwm-event-results-back': createNavigateBinding(
        'uwm-event-results-back',
        'Button',
        UWM_EVENT_ROUTES.detail,
      ),
    },
  };
}
