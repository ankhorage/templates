import type { BindingExpression } from '@ankhorage/contracts';

import { UWM_EVENT_OPERATIONS, UWM_EVENT_SLOT } from '../constants/eventMonitoring.js';

/*** Read one field of the stored event that the screen loader returned. */
export default function selectedEventField(field: string): BindingExpression {
  return { capability: UWM_EVENT_OPERATIONS.event, result: UWM_EVENT_SLOT, path: `data.${field}` };
}
