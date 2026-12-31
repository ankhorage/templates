import { type AppManifest, STRUCTURE_DESCRIPTOR } from '@ankhorage/contracts';
import type { MasterDetailRelationship } from '@ankhorage/contracts/navigator';
import { applyMutation, createStructureReferenceResolver } from '@ankhorage/structure';

import { ANKH_AUTHORING_MASTER_DETAIL_STRUCTURE } from '../constants/ankhAuthoringMasterDetail.js';
import type {
  ApplyManifestMasterDetailMutationInput,
  ApplyManifestMasterDetailMutationResult,
  ManifestMasterDetailMutationDiagnostic,
} from '../types/manifest-authoring.js';

import { findStackNavigator } from './findStackNavigator.js';
import { isStructureMutation } from './isStructureMutation.js';
import { toStructureValue } from './toStructureValue.js';
import { writeMasterDetail } from './writeMasterDetail.js';

const resolveNavigatorReference = createStructureReferenceResolver(STRUCTURE_DESCRIPTOR);

/***
 * Apply one ZORA-emitted mutation to the master-detail relationship of a manifest Stack. Routes,
 * screens and every other navigator member stay as they are.
 */
export function applyManifestMasterDetailMutation(
  manifest: AppManifest,
  input: ApplyManifestMasterDetailMutationInput,
): ApplyManifestMasterDetailMutationResult {
  const stack = findStackNavigator(manifest.navigator, input.navigatorPath);
  if (stack === undefined) return reject('missing-stack', 'The navigator path addresses no Stack.');
  const { mutation } = input;
  if (!isStructureMutation(mutation))
    return reject('invalid-mutation', 'Master-detail mutation is not a valid Structure mutation.');
  if (mutation.path[0] !== 'masterDetail')
    return reject('out-of-scope-mutation', 'Only the masterDetail relationship can be changed.');

  const current = stack.masterDetail === undefined ? {} : { masterDetail: stack.masterDetail };
  const applied = applyMutation(
    ANKH_AUTHORING_MASTER_DETAIL_STRUCTURE,
    toStructureValue(current),
    mutation,
    { resolveReference: resolveNavigatorReference },
  );
  if (!applied.ok) return reject('structure-mutation-rejected', applied.diagnostic.message);
  // Structure validated the value against the published MasterDetailRelationship descriptor.
  const next = applied.value as { readonly masterDetail?: MasterDetailRelationship };
  const written = writeMasterDetail(manifest, input.navigatorPath, next.masterDetail);
  return written.ok
    ? { diagnostics: [], manifest: written.manifest, status: 'updated' }
    : reject('invalid-manifest', written.message);
}

/*** Return one immutable rejection with the original manifest intentionally omitted. */
function reject(
  code: ManifestMasterDetailMutationDiagnostic['code'],
  message: string,
): ApplyManifestMasterDetailMutationResult {
  return { diagnostics: [{ code, message }], status: 'rejected' };
}
