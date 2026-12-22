import { STRUCTURE_DESCRIPTOR } from '@ankhorage/contracts';
import { collectBindingCapabilityOptions } from '@ankhorage/runtime/bindings';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

import type { AnkhAuthoringInputContext } from '../types/ankh-authoring-inputs.js';

import { resolveContractReference } from './resolveContractReference.js';

/*** Narrow the published invocation target to the capabilities Runtime metadata offers. */
export function createAnkhEventBindingDescriptor(
  catalogs: AnkhAuthoringInputContext['bindingCapabilities'],
): Pick<Required<StructureProjectionInput>, 'resolveReference' | 'structure'> | undefined {
  if (catalogs === undefined) return undefined;
  const values = collectBindingCapabilityOptions(catalogs).map(({ capability }) => capability.id);
  if (values.length === 0) return undefined;
  const invocation = STRUCTURE_DESCRIPTOR.descriptors.BindingInvocation.descriptor;
  return {
    resolveReference: (reference) => {
      const published = resolveContractReference(reference);
      return published === invocation
        ? {
            ...invocation,
            fields: { ...invocation.fields, capability: { value: { kind: 'enum', values } } },
          }
        : published;
    },
    structure: STRUCTURE_DESCRIPTOR.descriptors.EventBinding.descriptor,
  };
}
