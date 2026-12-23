import {
  type AppManifest,
  parseAppManifest,
  type ScreenMetadataSpec,
  type ScreenRequirements,
  type ScreenSpec,
  STRUCTURE_DESCRIPTOR,
} from '@ankhorage/contracts';
import { applyMutation, type StructureMutation } from '@ankhorage/structure';
import { readOwnProperty } from '@ankhorage/utility/object';

import type {
  ApplyManifestScreenMutationInput,
  ApplyManifestScreenMutationResult,
  ManifestScreenMutationDiagnostic,
  ScreenAuthoringResult,
} from '../types/manifest-authoring.js';

import { isStructureMutation } from './isStructureMutation.js';
import { materializeScreenRequirements } from './materializeScreenRequirements.js';
import { toStructureValue } from './toStructureValue.js';
import { updateScreenMetadata } from './updateScreenMetadata.js';
import { updateScreenRequirements } from './updateScreenRequirements.js';

const METADATA_STRUCTURE = STRUCTURE_DESCRIPTOR.descriptors.ScreenMetadataSpec.descriptor;
const REQUIREMENTS_STRUCTURE = STRUCTURE_DESCRIPTOR.descriptors.ScreenRequirements.descriptor;
const METADATA_FIELDS: ReadonlySet<string> = new Set(['description', 'name', 'title']);

/*** Apply one screen-detail Structure mutation to a single screen without changing its identity or UI tree. */
export function applyManifestScreenMutation(
  manifest: AppManifest,
  input: ApplyManifestScreenMutationInput,
): ApplyManifestScreenMutationResult {
  const screen = readOwnProperty<ScreenSpec>(manifest.screens, input.screenId);
  if (screen?.id !== input.screenId)
    return reject('missing-screen', `Screen "${input.screenId}" does not exist.`);

  const scopeDiagnostic = mutationScopeDiagnostic(input.mutation);
  if (scopeDiagnostic !== undefined) return reject(scopeDiagnostic.code, scopeDiagnostic.message);

  return input.mutation.path[0] === 'requires'
    ? applyRequirementsMutation(manifest, screen, input.mutation)
    : applyMetadataMutation(manifest, screen, input.mutation);
}

/*** Apply a mutation to the screen's metadata fields through the canonical metadata operation. */
function applyMetadataMutation(
  manifest: AppManifest,
  screen: ScreenSpec,
  mutation: StructureMutation,
): ApplyManifestScreenMutationResult {
  const applied = applyMutation(METADATA_STRUCTURE, toStructureValue(metadataOf(screen)), mutation);
  if (!applied.ok) return reject('structure-mutation-rejected', applied.diagnostic.message);
  // Structure validated the value against the published ScreenMetadataSpec descriptor.
  const metadata = applied.value as unknown as ScreenMetadataSpec;
  return accept(updateScreenMetadata(manifest, screen.id, metadata));
}

/*** Apply a mutation below `requires` through the canonical requirements operation. */
function applyRequirementsMutation(
  manifest: AppManifest,
  screen: ScreenSpec,
  mutation: StructureMutation,
): ApplyManifestScreenMutationResult {
  const applied = applyMutation(
    REQUIREMENTS_STRUCTURE,
    toStructureValue(materializeScreenRequirements(screen.requires)),
    { ...mutation, path: mutation.path.slice(1) },
  );
  if (!applied.ok) return reject('structure-mutation-rejected', applied.diagnostic.message);
  // Structure validated the value against the published ScreenRequirements descriptor.
  const requirements = applied.value as unknown as ScreenRequirements;
  return accept(updateScreenRequirements(manifest, screen.id, requirements));
}

/*** Select the published ScreenMetadataSpec fields and omit absent optional ones. */
function metadataOf({ description, id, name, title }: ScreenSpec): ScreenMetadataSpec {
  return {
    id,
    name,
    ...(title === undefined ? {} : { title }),
    ...(description === undefined ? {} : { description }),
  };
}

/*** Accept the screen operation's manifest only when Contracts validates it. */
function accept(result: ScreenAuthoringResult<AppManifest>): ApplyManifestScreenMutationResult {
  if (!result.ok) return reject('identity-changing-mutation', 'Screen identity cannot be changed.');
  const parsed = parseAppManifest(result.manifest);
  return parsed.ok
    ? { diagnostics: [], manifest: parsed.manifest, status: 'updated' }
    : reject('invalid-manifest', parsed.message);
}

/*** Reject malformed payloads and paths outside screen metadata and requirement entries. */
function mutationScopeDiagnostic(
  mutation: StructureMutation,
): ManifestScreenMutationDiagnostic | undefined {
  if (!isStructureMutation(mutation))
    return {
      code: 'invalid-mutation',
      message: 'Screen mutation is not a valid Structure mutation.',
    };
  const [field, family] = mutation.path;
  if (field === 'id')
    return { code: 'identity-changing-mutation', message: 'Screen identity cannot be changed.' };
  const inScope =
    field === 'requires' ? family !== undefined : field !== undefined && METADATA_FIELDS.has(field);
  return inScope
    ? undefined
    : {
        code: 'out-of-scope-mutation',
        message: 'Only screen metadata and requirement mutations are supported.',
      };
}

/*** Return one immutable rejection with the original manifest intentionally omitted. */
function reject(
  code: ManifestScreenMutationDiagnostic['code'],
  message: string,
): ApplyManifestScreenMutationResult {
  return { diagnostics: [{ code, message }], status: 'rejected' };
}
