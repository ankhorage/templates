import { createHeadingNode } from '../../../../../../internal/createHeadingNode.js';
import { createNavigateBinding } from '../../../../../../internal/createNavigateBinding.js';
import { createPrimaryActionNode } from '../../../../../../internal/createPrimaryActionNode.js';
import { UWM_EVENT_OPERATIONS, UWM_EVENT_ROUTES } from '../constants/eventMonitoring.js';
import type { UwmFeatureScreen } from '../types/screens.js';
import createInterpretationSection from '../utils/createInterpretationSection.js';
import createPrioritySection from '../utils/createPrioritySection.js';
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

/*** Create the risk context: related intervals, sampling priorities and interpretation. */
export default function createUwmEventRiskScreen(): UwmFeatureScreen {
  const event = createSelectedEventCard('uwm-event-risk-summary');
  const context = createRecordList({
    id: 'uwm-event-context',
    capability: UWM_EVENT_OPERATIONS.events,
    result: 'uwmEvents.context',
    empty: 'Missing evidence: no event is stored for this catchment.',
    title: recordField('kind'),
    eyebrow: evidenceLabel(recordField('evidence_class')),
    description: describeFields([
      ['Start', 'started_at'],
      ['End', 'ended_at'],
    ]),
  });
  const priorities = createPrioritySection();
  const interpretation = createInterpretationSection();
  return {
    screen: {
      id: 'monitoring-event-risk',
      name: 'Risk context',
      title: 'Risk context',
      description: 'Related event intervals, candidate sampling locations and interpretation.',
      dataLoaders: [
        loadSelectedEvent(),
        loadRecords(UWM_EVENT_OPERATIONS.events, 'uwmEvents.context', {
          'filter[catchment_id]': idOrNone(selectedEventField('catchment_id')),
          'filter[started_at][gte]': selectedEventField('started_at'),
          'filter[ended_at][lte]': selectedEventField('ended_at'),
          sort: literal('-started_at'),
        }),
        interpretation.loader,
      ],
      root: {
        id: 'uwm-event-risk-root',
        type: 'Screen',
        props: { width: 'default', scroll: true },
        children: [
          createHeadingNode('uwm-event-risk-title', 'Risk context', 1),
          event.node,
          createHeadingNode('uwm-event-context-title', 'Events in this event window'),
          context.node,
          createHeadingNode('uwm-event-priority-title', 'Candidate sampling locations'),
          ...priorities.nodes,
          ...interpretation.nodes,
          createPrimaryActionNode('uwm-event-risk-back', 'Back to event evidence'),
        ],
      },
    },
    dataBindings: Object.assign(
      {},
      event.dataBindings,
      context.dataBindings,
      priorities.dataBindings,
      interpretation.dataBindings,
      {
        'uwm-event-risk-back': createNavigateBinding(
          'uwm-event-risk-back',
          'Button',
          UWM_EVENT_ROUTES.detail,
        ),
      },
    ),
  };
}
