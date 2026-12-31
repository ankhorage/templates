import { STRUCTURE_DESCRIPTOR } from '@ankhorage/contracts';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

import { ANKH_AUTHORING_BINDING_INITIAL_VALUES } from '../constants/ankhAuthoringBindingChoices.js';
import type { AnkhAuthoringInputTarget } from '../types/ankh-authoring-inputs.js';

import { createAnkhBindingSourceContract } from './createAnkhBindingSourceContract.js';
import { resolveContractReference } from './resolveContractReference.js';

/***
 * Describe one PropBinding draft. Its open expression unions are switched through ZORA choices and
 * its sources are held to the host catalogs.
 */
export function createAnkhPropBindingDescriptor(
  context: Pick<AnkhAuthoringInputTarget, 'bindingCapabilities' | 'stateSources'>,
  draft: unknown,
): Pick<Required<StructureProjectionInput>, 'presentation' | 'resolveReference' | 'structure'> & {
  readonly accepts: (value: unknown) => boolean;
} {
  const structure = STRUCTURE_DESCRIPTOR.descriptors.PropBinding.descriptor;
  return {
    ...createAnkhBindingSourceContract(
      context,
      structure,
      draft,
      ANKH_AUTHORING_BINDING_INITIAL_VALUES,
    ),
    resolveReference: resolveContractReference,
    structure,
  };
}
