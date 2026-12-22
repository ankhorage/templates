import { STRUCTURE_DESCRIPTOR } from '@ankhorage/contracts';
import type { ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';
import { projectStructure } from '@ankhorage/zora/structure-projection';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

import { toStructureValue } from './toStructureValue.js';

interface Projection {
  readonly bindings: ComponentDataBindingRegistry;
  readonly node: UiNode;
}

/*** Project one exact published Contracts descriptor through ZORA without a local descriptor interpreter. */
export function projectAnkhAuthoringStructure(input: {
  readonly descriptorId: string;
  readonly mutationCapability: Capability['id'] | undefined;
  readonly statePath: readonly string[];
  readonly value: unknown;
  readonly idPrefix?: string;
  readonly mutationContext?: StructureProjectionInput['mutationContext'];
  readonly presentation?: StructureProjectionInput['presentation'];
}): Projection {
  const projection = projectStructure({
    idPrefix: input.idPrefix ?? `ankh-${input.statePath.join('-')}`,
    mode: input.mutationCapability === undefined ? 'read' : 'edit',
    ...(input.mutationCapability === undefined
      ? {}
      : { mutationCapability: input.mutationCapability }),
    ...(input.mutationContext === undefined ? {} : { mutationContext: input.mutationContext }),
    resolveReference: resolveContractReference,
    statePath: input.statePath,
    ...(input.presentation === undefined ? {} : { presentation: input.presentation }),
    structure: structure(input.descriptorId),
    value: toStructureValue(input.value),
  });
  if (!projection.ok) {
    throw new Error(
      `ZORA cannot project the "${input.descriptorId}" structure: ${projection.diagnostics.map(({ message }) => message).join(' ')}`,
    );
  }
  return projection;
}

/*** Resolve a descriptor document root or the published ThemeConfig token subsection it owns. */
function structure(descriptorId: string): StructureProjectionInput['structure'] {
  const definition = Object.values(STRUCTURE_DESCRIPTOR.descriptors).find(
    (candidate) => candidate.id === descriptorId,
  );
  if (definition) return definition.descriptor;
  return themeTokenStructure(descriptorId);
}

/*** Select the exact optional token field from the published ThemeGlobalTokenOverrides descriptor. */
function themeTokenStructure(descriptorId: string): StructureProjectionInput['structure'] {
  const section = descriptorId.replace('ThemeGlobalTokenOverrides.', '');
  const { fields } = STRUCTURE_DESCRIPTOR.descriptors.ThemeGlobalTokenOverrides.descriptor;
  if (section in fields) return fields[section as keyof typeof fields].value;
  throw new Error(`Contracts does not publish the structure descriptor "${descriptorId}".`);
}

/*** Resolve references within the published Contracts descriptor document for ZORA's canonical projection. */
function resolveContractReference(
  reference: Parameters<NonNullable<StructureProjectionInput['resolveReference']>>[0],
) {
  if (reference.packageName !== undefined && reference.packageName !== '@ankhorage/contracts') {
    return undefined;
  }
  return Object.values(STRUCTURE_DESCRIPTOR.descriptors).find(
    (definition) => definition.id === reference.id,
  )?.descriptor;
}
