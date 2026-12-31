import type { ComponentDataBindingRegistry } from '@ankhorage/contracts';

import type { AnkhAuthoringProjections } from '../types/ankh-authoring-projections.js';

/*** Take the bindings of a projection that may instead state why it could not be made. */
export function optionalProjectionBindings(
  projection: AnkhAuthoringProjections['componentRecipe' | 'masterDetail'],
): ComponentDataBindingRegistry {
  return projection && 'node' in projection ? projection.bindings : {};
}
