import { ANKH_AUTHORING_MEDIA_DRAFT_STRUCTURE } from '../constants/ankhAuthoringDraft.js';
import type {
  ApplyAnkhMediaDraftMutationInput,
  ApplyAnkhMediaDraftMutationResult,
} from '../types/ankh-authoring-inputs.js';

import { applyAnkhValueDraftMutation } from './applyAnkhValueDraftMutation.js';

/***
 * Apply one ZORA-emitted mutation to the URL registration draft. The host keeps the draft: nothing is
 * stored here and the manifest does not change.
 */
export function applyAnkhMediaDraftMutation(
  input: ApplyAnkhMediaDraftMutationInput,
): ApplyAnkhMediaDraftMutationResult {
  return applyAnkhValueDraftMutation(ANKH_AUTHORING_MEDIA_DRAFT_STRUCTURE, input, 'media');
}
