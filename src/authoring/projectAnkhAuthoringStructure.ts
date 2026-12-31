import { STRUCTURE_DESCRIPTOR } from '@ankhorage/contracts';
import type { ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';
import { projectStructure } from '@ankhorage/zora/structure-projection';
import type {
  StructurePresentationVariant,
  StructureProjectionInput,
} from '@ankhorage/zora/structure-projection';

import { resolveContractReference } from './resolveContractReference.js';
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
  readonly presentationVariants?:
    Readonly<Record<string, StructurePresentationVariant>> | undefined;
  /*** Member of a published descriptor to project; otherwise `descriptorId` selects the structure. */
  readonly structure?: StructureProjectionInput['structure'];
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
    ...(input.presentation === undefined && input.presentationVariants === undefined
      ? {}
      : { presentation: withVariants(input.presentation, input.presentationVariants) }),
    structure: input.structure ?? structure(input.descriptorId),
    value: toStructureValue(input.value),
  });
  if (!projection.ok) {
    throw new Error(
      `ZORA cannot project the "${input.descriptorId}" structure: ${projection.diagnostics.map(({ message }) => message).join(' ')}`,
    );
  }
  return projection;
}

/*** Add arrangement hints while retaining owner hints, including wildcard-owned restrictions. */
function withVariants(
  owner: StructureProjectionInput['presentation'],
  variants: Readonly<Record<string, StructurePresentationVariant>> | undefined,
): NonNullable<StructureProjectionInput['presentation']> {
  if (variants === undefined) return owner ?? {};
  return {
    ...owner,
    ...Object.fromEntries(
      Object.entries(variants).map(([path, variant]) => [
        path,
        { ...ownerHint(owner, path), variant },
      ]),
    ),
  };
}

/*** Resolve the owner hint that ZORA would apply to an exact or wildcard value path. */
function ownerHint(
  owner: StructureProjectionInput['presentation'],
  path: string,
): NonNullable<StructureProjectionInput['presentation']>[string] | undefined {
  if (owner === undefined) return undefined;
  const exact = Object.entries(owner).find(([key]) => key === path)?.[1];
  if (exact !== undefined) return exact;
  const segments = path.split('/');
  return Object.entries(owner).find(([pattern]) => {
    const parts = pattern.split('/');
    return (
      parts.length === segments.length &&
      parts.every((part, index) => part === '*' || part === segments.at(index))
    );
  })?.[1];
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
