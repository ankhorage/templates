import { createTextNode } from '../../../../../../internal/createTextNode.js';
import { UWM_EVENT_OPERATIONS } from '../constants/eventMonitoring.js';
import type { UwmSection } from '../types/forms.js';
import createEvidenceRequest from './createEvidenceRequest.js';
import createRecordList from './createRecordList.js';
import literal from './literal.js';
import recordField from './recordField.js';

const RESULT = 'uwmEvents.priorities';

/*** Create the sampling priorities the host ranks for the selected event, in their returned order. */
export default function createPrioritySection(): UwmSection {
  const request = createEvidenceRequest('uwm-event-rank', RESULT);
  const list = createRecordList({
    id: 'uwm-event-priorities',
    capability: UWM_EVENT_OPERATIONS.assessEvidence,
    result: RESULT,
    source: {
      kind: 'fallback',
      value: {
        capability: UWM_EVENT_OPERATIONS.assessEvidence,
        result: RESULT,
        path: 'data.samplingPriorities',
      },
      fallback: literal([]),
    },
    empty: 'No sampling location is recorded for this event, its infrastructure or catchment.',
    title: recordField('name'),
    eyebrow: { kind: 'string', parts: [literal('Priority '), recordField('tier')] },
    description: {
      kind: 'string',
      parts: [recordField('reasons.0'), literal(' · '), recordField('reasons.1')],
    },
  });
  return {
    nodes: [
      createTextNode(
        'uwm-event-priority-basis',
        'The recorded event location and points at the same infrastructure come before other points in the catchment; unsampled points come first. This is a planning order, not a risk score, safety or compliance statement. State the context window to rank.',
        'bodySmall',
      ),
      ...request.nodes,
      list.node,
    ],
    dataBindings: { ...request.dataBindings, ...list.dataBindings },
  };
}
