import type { EventBinding } from '@ankhorage/contracts';

import type { UwmActionButton, UwmSection } from '../types/forms.js';

/*** Create a button that runs the given actions once its inputs are complete. */
export default function createActionButton(
  button: UwmActionButton,
  events: readonly EventBinding[],
): UwmSection {
  return {
    nodes: [
      {
        id: button.id,
        type: 'Button',
        props: { children: button.label, variant: 'solid', size: 'l', disabled: true },
      },
    ],
    dataBindings: {
      [button.id]: {
        componentId: button.id,
        componentType: 'Button',
        props: { disabled: { value: button.disabled } },
        events: { press: events },
      },
    },
  };
}
