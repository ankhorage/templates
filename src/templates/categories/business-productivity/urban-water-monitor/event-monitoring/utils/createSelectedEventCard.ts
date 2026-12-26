import type { BindingExpression, ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';

import evidenceLabel from './evidenceLabel.js';
import literal from './literal.js';
import selectedEventField from './selectedEventField.js';
import valueOr from './valueOr.js';

/*** Show the selected event's kind, evidence status and recorded time interval. */
export default function createSelectedEventCard(id: string): {
  readonly node: UiNode;
  readonly dataBindings: ComponentDataBindingRegistry;
} {
  const description: BindingExpression = {
    kind: 'string',
    parts: [
      literal('Start: '),
      valueOr(selectedEventField('started_at'), 'not recorded'),
      literal(' · End: '),
      valueOr(selectedEventField('ended_at'), 'not recorded'),
      literal(' · Method: '),
      valueOr(selectedEventField('method'), 'not recorded'),
      literal(' · Source record: '),
      valueOr(selectedEventField('source_record_id'), 'not recorded'),
    ],
  };
  return {
    node: {
      id,
      type: 'Card',
      props: {
        title: 'No event selected',
        eyebrow: 'Select an event on the timeline',
        description: '',
      },
    },
    dataBindings: {
      [id]: {
        componentId: id,
        componentType: 'Card',
        props: {
          title: {
            value: valueOr(selectedEventField('kind'), 'No event selected'),
            loading: { state: 'loading', value: literal('Loading event…') },
            error: { state: 'error', value: literal('Event could not be loaded') },
          },
          eyebrow: { value: evidenceLabel(selectedEventField('evidence_class')) },
          description: { value: description },
        },
      },
    },
  };
}
