import { createHeadingNode } from '../../../../../../internal/createHeadingNode.js';
import { createNavigateBinding } from '../../../../../../internal/createNavigateBinding.js';
import { createPrimaryActionNode } from '../../../../../../internal/createPrimaryActionNode.js';
import { createTextNode } from '../../../../../../internal/createTextNode.js';
import { UWM_EVENT_OPERATIONS, UWM_EVENT_ROUTES } from '../constants/eventMonitoring.js';
import type { UwmFeatureScreen } from '../types/screens.js';
import createInterpretationSection from '../utils/createInterpretationSection.js';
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
  const priorities = (
    [
      ['uwm-event-at-location', 'location_id', 'id', 'Priority 1 · Recorded event location'],
      [
        'uwm-event-at-asset',
        'infrastructure_id',
        'infrastructure_id',
        'Priority 1 · At the event infrastructure',
      ],
      ['uwm-event-in-catchment', 'catchment_id', 'catchment_id', 'Priority 2 · Same catchment'],
    ] as const
  ).map(([id, eventField, filterField, basis]) => ({
    loader: loadRecords(UWM_EVENT_OPERATIONS.locations, `uwmEvents.${id}`, {
      [`filter[${filterField}]`]: idOrNone(selectedEventField(eventField)),
      sort: literal('name'),
    }),
    list: createRecordList({
      id,
      capability: UWM_EVENT_OPERATIONS.locations,
      result: `uwmEvents.${id}`,
      empty: `${basis}: no sampling location is recorded.`,
      title: recordField('name'),
      eyebrow: literal(basis),
      description: describeFields([['Kind', 'kind']]),
    }),
  }));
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
        ...priorities.map(({ loader }) => loader),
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
          createTextNode(
            'uwm-event-priority-basis',
            'Rule: the recorded event location and points at the same infrastructure come before other points in the catchment. This is a planning order, not a risk score, safety or compliance statement. A location can appear under more than one rule.',
            'bodySmall',
          ),
          ...priorities.map(({ list }) => list.node),
          ...interpretation.nodes,
          createPrimaryActionNode('uwm-event-risk-back', 'Back to event evidence'),
        ],
      },
    },
    dataBindings: Object.assign(
      {},
      event.dataBindings,
      context.dataBindings,
      ...priorities.map(({ list }) => list.dataBindings),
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
