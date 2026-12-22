import { STRUCTURE_DESCRIPTOR } from '@ankhorage/contracts';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

/*** Resolve references within the published Contracts descriptor document for ZORA's canonical projection. */
export function resolveContractReference(
  reference: Parameters<NonNullable<StructureProjectionInput['resolveReference']>>[0],
) {
  if (reference.packageName !== undefined && reference.packageName !== '@ankhorage/contracts') {
    return undefined;
  }
  return Object.values(STRUCTURE_DESCRIPTOR.descriptors).find(
    (definition) => definition.id === reference.id,
  )?.descriptor;
}
