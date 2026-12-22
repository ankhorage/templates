import { STRUCTURE_DESCRIPTOR } from '@ankhorage/contracts';
import type { ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';
import { isRecord } from '@ankhorage/utility/object';
import { projectStructure } from '@ankhorage/zora/structure-projection';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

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
  readonly presentation?: StructureProjectionInput['presentation'];
}): Projection {
  const projection = projectStructure({
    idPrefix: input.idPrefix ?? `ankh-${input.statePath.join('-')}`,
    mode: input.mutationCapability === undefined ? 'read' : 'edit',
    ...(input.mutationCapability === undefined
      ? {}
      : { mutationCapability: input.mutationCapability }),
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

/*** Convert supplied Contracts values to the JSON-safe value shape accepted by the published Structure projection. */
function toStructureValue(value: unknown): StructureProjectionInput['value'] {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return value;
  if (typeof value === 'number') {
    if (Number.isFinite(value)) return value;
    throw new Error('Structure projection accepts only finite numbers.');
  }
  if (Array.isArray(value)) return value.map(toStructureValue);
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, toStructureValue(entry)]),
    );
  }
  throw new Error('Structure projection accepts only serializable Contracts values.');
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
