import { createHeadingNode } from '../../../../../../internal/createHeadingNode.js';
import { createTextNode } from '../../../../../../internal/createTextNode.js';
import { UWM_EVENT_OPERATIONS } from '../constants/eventMonitoring.js';
import type { UwmSection } from '../types/forms.js';
import createActionButton from './createActionButton.js';
import createRecordList from './createRecordList.js';
import describeFields from './describeFields.js';
import idOrNone from './idOrNone.js';
import literal from './literal.js';
import readDraft from './readDraft.js';
import recordField from './recordField.js';
import unlessFilled from './unlessFilled.js';

const RESULT = 'uwmEvents.comparison';

/*** Create the host comparison of model results with measurements, kept visibly apart. */
export default function createComparisonSection(): UwmSection {
  const run = createActionButton(
    {
      id: 'uwm-event-compare',
      label: 'Compare with measurements',
      disabled: unlessFilled(['eventId']),
    },
    [
      {
        target: {
          capability: UWM_EVENT_OPERATIONS.compareMeasurements,
          input: {
            body: { kind: 'object', fields: { eventId: idOrNone(readDraft('eventId')) } },
          },
          result: RESULT,
        },
      },
    ],
  );
  const measurements = createRecordList({
    id: 'uwm-event-comparison-measurements',
    capability: UWM_EVENT_OPERATIONS.compareMeasurements,
    result: RESULT,
    source: { capability: 'context.record', path: 'measurements' },
    empty: 'Missing evidence: no comparable measurement for this model result.',
    title: recordField('valueState'),
    eyebrow: literal('Measurement'),
    description: describeFields([
      ['Measured value', 'measured'],
      ['Measured minus modelled', 'difference'],
    ]),
  });
  const comparisons = createRecordList({
    id: 'uwm-event-comparison',
    capability: UWM_EVENT_OPERATIONS.compareMeasurements,
    result: RESULT,
    source: {
      kind: 'fallback',
      value: { capability: UWM_EVENT_OPERATIONS.compareMeasurements, result: RESULT, path: 'data' },
      fallback: literal([]),
    },
    empty: 'No model result is stored for this event, so there is nothing to compare.',
    title: recordField('model'),
    eyebrow: literal('Model result · not a measurement'),
    description: describeFields([
      ['Modelled value', 'modelled'],
      ['Unit', 'unit'],
      ['Uncertainty', 'uncertainty'],
    ]),
    children: [measurements.node],
  });
  return {
    nodes: [
      createHeadingNode('uwm-event-comparison-title', 'Model and measurement comparison'),
      createTextNode(
        'uwm-event-comparison-note',
        'Pairs only the same parameter, unit, location and interval. No limit, compliance or safety judgement is derived. Nothing shown below means nothing has been compared yet.',
        'bodySmall',
      ),
      ...run.nodes,
      comparisons.node,
    ],
    dataBindings: {
      ...run.dataBindings,
      ...comparisons.dataBindings,
      ...measurements.dataBindings,
    },
  };
}
