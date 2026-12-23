import type {
  AnkhAuthoringScreenMutationRequest,
  ApplyManifestScreenMutationInput,
} from '../types/manifest-authoring.js';

import { toStructureMutation } from './toStructureMutation.js';

/*** Rebase one screen-detail projection request onto ScreenSpec for `applyManifestScreenMutation`. */
export function createManifestScreenMutationInput(
  request: AnkhAuthoringScreenMutationRequest,
): ApplyManifestScreenMutationInput {
  return {
    mutation: toStructureMutation(request, [...request.pathPrefix, ...request.path]),
    screenId: request.screenId,
  };
}
