import { createHeadingNode } from '../../../../../../internal/createHeadingNode.js';
import { createNavigateBinding } from '../../../../../../internal/createNavigateBinding.js';
import { createPrimaryActionNode } from '../../../../../../internal/createPrimaryActionNode.js';
import { createTextNode } from '../../../../../../internal/createTextNode.js';
import { UWM_EVENT_OPERATIONS, UWM_EVENT_ROUTES } from '../constants/eventMonitoring.js';
import type { UwmFeatureScreen } from '../types/screens.js';
import createAssessmentSection from '../utils/createAssessmentSection.js';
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

/*** Create the event detail with its overflow evidence and linked samples. */
export default function createUwmEventDetailScreen(): UwmFeatureScreen {
  const event = createSelectedEventCard('uwm-event-detail-summary');
  const overflows = createRecordList({
    id: 'uwm-event-overflows',
    capability: UWM_EVENT_OPERATIONS.events,
    result: 'uwmEvents.overflows',
    empty:
      'Missing evidence: no overflow record exists for this infrastructure. Rainfall or runoff does not replace it.',
    title: literal('Overflow record'),
    eyebrow: evidenceLabel(recordField('evidence_class')),
    description: describeFields([
      ['Start', 'started_at'],
      ['End', 'ended_at'],
      ['Method', 'method'],
    ]),
  });
  const samples = createRecordList({
    id: 'uwm-event-samples',
    capability: UWM_EVENT_OPERATIONS.samples,
    result: 'uwmEvents.samples',
    empty: 'Missing evidence: no sample is linked to this event.',
    title: recordField('qr_code'),
    eyebrow: recordField('sample_kind'),
    description: describeFields([
      ['Collected', 'collected_at'],
      ['Interval start', 'interval_start'],
      ['Interval end', 'interval_end'],
      ['Method', 'method'],
    ]),
  });
  const assessment = createAssessmentSection();
  return {
    screen: {
      id: 'monitoring-event-detail',
      name: 'Event evidence',
      title: 'Event evidence',
      description: 'Recorded time, overflow evidence and linked samples of one event.',
      dataLoaders: [
        loadSelectedEvent(),
        loadRecords(UWM_EVENT_OPERATIONS.events, 'uwmEvents.overflows', {
          'filter[kind]': literal('overflow'),
          'filter[infrastructure_id]': idOrNone(selectedEventField('infrastructure_id')),
          'filter[started_at][gte]': selectedEventField('started_at'),
          'filter[ended_at][lte]': selectedEventField('ended_at'),
          sort: literal('-started_at'),
        }),
        loadRecords(UWM_EVENT_OPERATIONS.samples, 'uwmEvents.samples', {
          'filter[event_id]': idOrNone(selectedEventField('id')),
        }),
      ],
      root: {
        id: 'uwm-event-detail-root',
        type: 'Screen',
        props: { width: 'default', scroll: true },
        children: [
          createHeadingNode('uwm-event-detail-title', 'Event evidence', 1),
          event.node,
          createHeadingNode('uwm-event-overflow-title', 'Overflow records in this event window'),
          createTextNode(
            'uwm-event-overflow-note',
            'Only overflow records of this asset wholly within the recorded event start and end are listed. An event without an end has no inferred window.',
            'bodySmall',
          ),
          overflows.node,
          createHeadingNode('uwm-event-samples-title', 'Linked samples'),
          samples.node,
          ...assessment.nodes,
          createPrimaryActionNode('uwm-event-to-risk', 'Risk context and sampling priorities'),
          createPrimaryActionNode('uwm-event-to-results', 'Scientific results'),
          createPrimaryActionNode('uwm-event-to-timeline', 'Back to timeline'),
        ],
      },
    },
    dataBindings: {
      ...event.dataBindings,
      ...overflows.dataBindings,
      ...samples.dataBindings,
      ...assessment.dataBindings,
      'uwm-event-to-risk': createNavigateBinding(
        'uwm-event-to-risk',
        'Button',
        UWM_EVENT_ROUTES.risk,
      ),
      'uwm-event-to-results': createNavigateBinding(
        'uwm-event-to-results',
        'Button',
        UWM_EVENT_ROUTES.results,
      ),
      'uwm-event-to-timeline': createNavigateBinding(
        'uwm-event-to-timeline',
        'Button',
        UWM_EVENT_ROUTES.timeline,
      ),
    },
  };
}
