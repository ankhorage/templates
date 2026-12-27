import type { BindingExpression } from '@ankhorage/contracts';

import { createHeadingNode } from '../../../../../../internal/createHeadingNode.js';
import { createTextNode } from '../../../../../../internal/createTextNode.js';
import { UWM_EVENT_OPERATIONS } from '../constants/eventMonitoring.js';
import type { UwmSection } from '../types/forms.js';
import createEvidenceRequest from './createEvidenceRequest.js';
import createRecordList from './createRecordList.js';
import literal from './literal.js';
import valueOr from './valueOr.js';

const RESULT = 'uwmEvents.assessment';

/*** Create the host assessment of the selected event, naming inference and absent evidence. */
export default function createAssessmentSection(): UwmSection {
  const request = createEvidenceRequest('uwm-event-assess', RESULT);
  const statements = (
    [
      ['uwm-event-missing', 'missing', 'Missing evidence', 'No listed evidence is missing.'],
      [
        'uwm-event-uncertainty',
        'uncertainty',
        'Uncertainty',
        'No model estimate without stated uncertainty was found.',
      ],
    ] as const
  ).map(([id, field, label, empty]) =>
    createRecordList({
      id,
      capability: UWM_EVENT_OPERATIONS.assessEvidence,
      result: RESULT,
      source: { kind: 'fallback', value: assessed(field), fallback: literal([]) },
      empty,
      title: { capability: 'context.record' },
      eyebrow: literal(label),
      description: literal(''),
    }),
  );
  return {
    nodes: [
      createHeadingNode('uwm-event-assessment-title', 'Evidence assessment'),
      createTextNode(
        'uwm-event-assessment-note',
        'Uses the context window you state. Rainfall or runoff alone never documents an overflow. Nothing shown below means nothing has been assessed yet.',
        'bodySmall',
      ),
      ...request.nodes,
      {
        id: 'uwm-event-assessment',
        type: 'Card',
        props: { title: 'Not assessed yet', eyebrow: '', description: '' },
      },
      ...statements.map(({ node }) => node),
    ],
    dataBindings: Object.assign(
      {
        'uwm-event-assessment': {
          componentId: 'uwm-event-assessment',
          componentType: 'Card',
          props: {
            title: { value: overflowLabel() },
            eyebrow: { value: timeStatusLabel() },
            description: { value: describeAssessment() },
          },
        },
      },
      request.dataBindings,
      ...statements.map(({ dataBindings }) => dataBindings),
    ),
  };
}

/*** Read one field of the returned assessment. */
function assessed(field: string): BindingExpression {
  return {
    capability: UWM_EVENT_OPERATIONS.assessEvidence,
    result: RESULT,
    path: `data.assessment.${field}`,
  };
}

/*** Name what documents an overflow; a modelled overflow is never presented as documented. */
function overflowLabel(): BindingExpression {
  return {
    kind: 'lookup',
    source: assessed('overflow'),
    cases: [
      { key: 'documented', value: literal('Overflow documented by a measured or observed record') },
      { key: 'modelled_only', value: literal('Overflow only modelled · not observed') },
      { key: 'not_documented', value: literal('No overflow documented') },
    ],
    fallback: literal('Not assessed yet'),
  };
}

/*** Name whether the event time is measured, observed or only inferred. */
function timeStatusLabel(): BindingExpression {
  return {
    kind: 'lookup',
    source: assessed('timeStatus'),
    cases: [
      { key: 'measured', value: literal('Event time measured') },
      { key: 'observed', value: literal('Event time observed') },
      { key: 'inferred', value: literal('Event time inferred by a model') },
    ],
    fallback: literal(''),
  };
}

/*** Count the supporting records by their relation to the event and repeat the window basis. */
function describeAssessment(): BindingExpression {
  const counts = [
    ['Linked samples', 'linkedSampleIds'],
    ['Samples in the window only', 'timeWindowSampleIds'],
    ['Measurements in the window', 'measurementIds'],
    ['Model results', 'scenarioIds'],
  ] as const;
  return {
    kind: 'string',
    parts: [
      ...counts.flatMap(([label, field]) => [
        literal(`${label}: `),
        {
          kind: 'transform' as const,
          value: assessed(field),
          transforms: ['length' as const],
        },
        literal(' · '),
      ]),
      literal('Window basis: '),
      valueOr(assessed('windowBasis'), 'not stated'),
    ],
  };
}
