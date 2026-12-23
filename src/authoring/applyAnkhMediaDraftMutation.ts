import { applyMutation } from '@ankhorage/structure';
import { isDeepEqual } from '@ankhorage/utility/object';

import { ANKH_AUTHORING_MEDIA_DRAFT_STRUCTURE } from '../constants/ankhAuthoringDraft.js';
import type {
  ApplyAnkhMediaDraftMutationInput,
  ApplyAnkhMediaDraftMutationResult,
} from '../types/ankh-authoring-inputs.js';

import { isStructureMutation } from './isStructureMutation.js';
import { toStructureMutation } from './toStructureMutation.js';
import { toStructureValue } from './toStructureValue.js';

/***
 * Apply one ZORA-emitted mutation to the URL registration draft. The host keeps the draft: nothing is
 * stored here and the manifest does not change.
 */
export function applyAnkhMediaDraftMutation(
  input: ApplyAnkhMediaDraftMutationInput,
): ApplyAnkhMediaDraftMutationResult {
  const { draft, request } = input;
  if (!isStructureMutation(request)) {
    return { reason: 'The request is not a Structure mutation.', status: 'rejected' };
  }
  if (!isDeepEqual(request.draftPath, draft.statePath)) {
    return { reason: 'The request does not address the supplied media draft.', status: 'rejected' };
  }
  const applied = applyMutation(
    ANKH_AUTHORING_MEDIA_DRAFT_STRUCTURE,
    toStructureValue(draft.value),
    toStructureMutation(request, request.path),
  );
  return applied.ok
    ? { status: 'updated', value: applied.value }
    : { reason: applied.diagnostic.message, status: 'rejected' };
}
