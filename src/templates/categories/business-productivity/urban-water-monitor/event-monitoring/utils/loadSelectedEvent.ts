import type { ScreenDataLoaderDefinition } from '@ankhorage/contracts';

import { UWM_EVENT_OPERATIONS, UWM_EVENT_SLOT } from '../constants/eventMonitoring.js';
import idOrNone from './idOrNone.js';

/*** Declare the screen loader of the event selected on the timeline. */
export default function loadSelectedEvent(): ScreenDataLoaderDefinition {
  return {
    capability: UWM_EVENT_OPERATIONS.event,
    result: UWM_EVENT_SLOT,
    input: {
      params: {
        kind: 'object',
        fields: { id: idOrNone({ capability: 'state.uwmEvents', path: 'eventId' }) },
      },
    },
  };
}
