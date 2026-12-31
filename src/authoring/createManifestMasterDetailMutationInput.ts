import type {
  AnkhAuthoringMasterDetailMutationRequest,
  ApplyManifestMasterDetailMutationInput,
} from '../types/manifest-authoring.js';

import { toStructureMutation } from './toStructureMutation.js';

/*** Strip host context from one projection request for `applyManifestMasterDetailMutation`. */
export function createManifestMasterDetailMutationInput(
  request: AnkhAuthoringMasterDetailMutationRequest,
): ApplyManifestMasterDetailMutationInput {
  return {
    mutation: toStructureMutation(request, request.path),
    navigatorPath: request.navigatorPath,
  };
}
