import { createHeadingNode } from '../../../../../../internal/createHeadingNode.js';
import { createTextNode } from '../../../../../../internal/createTextNode.js';
import { UWM_EVENT_OPERATIONS, UWM_EVENT_ROUTES } from '../constants/eventMonitoring.js';
import type { UwmFeatureScreen } from '../types/screens.js';
import createCandidateSection from '../utils/createCandidateSection.js';
import createRecordList from '../utils/createRecordList.js';
import describeFields from '../utils/describeFields.js';
import evidenceLabel from '../utils/evidenceLabel.js';
import literal from '../utils/literal.js';
import loadRecords from '../utils/loadRecords.js';
import recordField from '../utils/recordField.js';

/*** Create the hydrological event timeline, kept separate from community events. */
export default function createUwmEventTimelineScreen(): UwmFeatureScreen {
  const events = createRecordList({
    id: 'uwm-event-timeline',
    capability: UWM_EVENT_OPERATIONS.events,
    result: 'uwmEvents.timeline',
    empty:
      'No hydrological event is stored for this filter. This is not evidence that none occurred.',
    title: recordField('kind'),
    eyebrow: evidenceLabel(recordField('evidence_class')),
    description: describeFields([
      ['Start', 'started_at'],
      ['End', 'ended_at'],
    ]),
    actions: [
      {
        id: 'uwm-event-open',
        label: 'Open event',
        events: [
          {
            target: {
              capability: 'state.set',
              input: { path: literal('uwmEvents.eventId'), value: recordField('id') },
            },
          },
          {
            target: {
              capability: 'navigator.navigate',
              input: { route: literal(UWM_EVENT_ROUTES.detail) },
            },
          },
        ],
      },
    ],
  });
  const loader = loadRecords(UWM_EVENT_OPERATIONS.events, 'uwmEvents.timeline', {
    sort: literal('-started_at'),
    'filter[kind]': { capability: 'state.uwmEvents', path: 'kind' },
  });
  const candidates = createCandidateSection(loader);
  return {
    screen: {
      id: 'monitoring-events',
      name: 'Monitoring events',
      title: 'Hydrological events',
      description: 'Rainfall, runoff and overflow records with their evidence status.',
      dataLoaders: [loader],
      root: {
        id: 'uwm-event-timeline-root',
        type: 'Screen',
        props: { width: 'default', scroll: true },
        children: [
          createHeadingNode('uwm-event-timeline-title', 'Hydrological events', 1),
          createTextNode(
            'uwm-event-timeline-note',
            'Rainfall alone does not show that an overflow happened, and no first flush is assumed. Newest events come first.',
            'bodySmall',
          ),
          {
            id: 'uwm-event-radar-open',
            type: 'Button',
            props: { children: 'Radar precipitation at a monitoring location', variant: 'soft' },
          },
          {
            id: 'uwm-event-kind',
            type: 'ChipGroup',
            props: {
              items: [
                { value: 'all', label: 'All' },
                { value: 'rainfall', label: 'Rainfall' },
                { value: 'runoff', label: 'Runoff and discharge' },
                { value: 'overflow', label: 'Overflow' },
              ],
              value: 'all',
              size: 's',
              wrap: true,
            },
          },
          events.node,
          ...candidates.nodes,
        ],
      },
    },
    dataBindings: {
      'uwm-event-radar-open': {
        componentId: 'uwm-event-radar-open',
        componentType: 'Button',
        events: {
          press: [
            {
              target: {
                capability: 'navigator.navigate',
                input: { route: literal('/map/radar') },
              },
            },
          ],
        },
      },
      ...events.dataBindings,
      ...candidates.dataBindings,
      'uwm-event-kind': {
        componentId: 'uwm-event-kind',
        componentType: 'ChipGroup',
        props: {
          value: {
            value: {
              kind: 'fallback',
              value: { capability: 'state.uwmEvents', path: 'kind' },
              fallback: literal('all'),
            },
          },
        },
        events: {
          valueChange: [
            {
              target: {
                capability: 'state.set',
                input: {
                  path: literal('uwmEvents.kind'),
                  value: { capability: 'chipGroup.valueChange', path: 'payload.value' },
                },
              },
              when: {
                source: { capability: 'chipGroup.valueChange', path: 'payload.value' },
                operator: 'neq',
                value: literal('all'),
              },
            },
            {
              target: {
                capability: 'state.delete',
                input: { path: literal('uwmEvents.kind') },
              },
              when: {
                source: { capability: 'chipGroup.valueChange', path: 'payload.value' },
                operator: 'eq',
                value: literal('all'),
              },
            },
          ],
        },
      },
    },
  };
}
