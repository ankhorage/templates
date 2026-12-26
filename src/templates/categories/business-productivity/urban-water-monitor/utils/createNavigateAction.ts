import type { EventBinding } from '@ankhorage/contracts';

import { literal } from './literal.js';

/*** Navigate to one local route from a component event. */
export function createNavigateAction(route: string): EventBinding {
  return { target: { capability: 'navigator.navigate', input: { route: literal(route) } } };
}
