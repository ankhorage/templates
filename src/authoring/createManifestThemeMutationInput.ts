import type { StructureMutation } from '@ankhorage/structure';

import type {
  AnkhAuthoringThemeMutationRequest,
  ApplyManifestThemeMutationInput,
} from '../types/manifest-authoring.js';

/*** Rebase one Theme projection request onto ThemeConfig for `applyManifestThemeMutation`. */
export function createManifestThemeMutationInput(
  request: AnkhAuthoringThemeMutationRequest,
): ApplyManifestThemeMutationInput {
  return { mutation: rebasedMutation(request), themeId: request.themeId };
}

/*** Keep only canonical Structure fields so host context never becomes part of the mutation. */
function rebasedMutation(request: AnkhAuthoringThemeMutationRequest): StructureMutation {
  const path = [...request.pathPrefix, ...request.path];
  switch (request.kind) {
    case 'set':
      return { kind: request.kind, path, value: request.value };
    case 'unset':
      return { kind: request.kind, path };
    case 'rename-key':
      return { fromKey: request.fromKey, kind: request.kind, path, toKey: request.toKey };
    case 'move-ordered-list-item':
      return {
        destinationIndex: request.destinationIndex,
        expectedList: request.expectedList,
        kind: request.kind,
        path,
        sourceIndex: request.sourceIndex,
      };
  }
}
