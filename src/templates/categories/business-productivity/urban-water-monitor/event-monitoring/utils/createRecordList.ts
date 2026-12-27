import type { ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';

import { createTextNode } from '../../../../../../internal/createTextNode.js';
import type { UwmRecordList } from '../types/records.js';

/*** Render one loaded collection as cards, with an explicit statement when no record exists. */
export default function createRecordList(list: UwmRecordList): {
  readonly node: UiNode;
  readonly dataBindings: ComponentDataBindingRegistry;
} {
  const cardId = `${list.id}-card`;
  const actions = list.actions ?? [];
  return {
    node: {
      id: list.id,
      type: 'View',
      repeat: {
        source: list.source ?? { capability: list.capability, result: list.result, path: 'data' },
        itemAlias: 'record',
        empty: [createTextNode(`${list.id}-empty`, list.empty, 'bodySmall')],
      },
      children: [
        {
          id: cardId,
          type: 'Card',
          props: { title: '', eyebrow: '', description: '', compact: true },
          children: actions.map(({ id, label }) => ({
            id,
            type: 'Button',
            props: { children: label, variant: 'outline' },
          })),
        },
        ...(list.children ?? []),
      ],
    },
    dataBindings: {
      [cardId]: {
        componentId: cardId,
        componentType: 'Card',
        props: {
          title: { value: list.title },
          eyebrow: { value: list.eyebrow },
          description: { value: list.description },
        },
      },
      ...Object.fromEntries(
        actions.map(({ id, events }) => [
          id,
          { componentId: id, componentType: 'Button', events: { press: events } },
        ]),
      ),
    },
  };
}
