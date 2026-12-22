import type {
  AnkhAuthoringThemeMutationRequest,
  ApplyManifestThemeMutationInput,
} from '../types/manifest-authoring.js';

import { toStructureMutation } from './toStructureMutation.js';

/*** Rebase one Theme projection request onto ThemeConfig for `applyManifestThemeMutation`. */
export function createManifestThemeMutationInput(
  request: AnkhAuthoringThemeMutationRequest,
): ApplyManifestThemeMutationInput {
  return {
    mutation: toStructureMutation(request, [...request.pathPrefix, ...request.path]),
    themeId: request.themeId,
  };
}
