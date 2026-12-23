import { ANKH_AUTHORING_SCREEN_DRAFT_STRUCTURE } from '../constants/ankhAuthoringDraft.js';
import type {
  ApplyAnkhScreenDraftMutationInput,
  ApplyAnkhScreenDraftMutationResult,
} from '../types/ankh-authoring-inputs.js';

import { applyAnkhValueDraftMutation } from './applyAnkhValueDraftMutation.js';

/***
 * Apply one ZORA-emitted mutation to the blank screen draft. The host keeps the draft: nothing is
 * stored here and the manifest does not change until the host applies `createScreen`.
 */
export function applyAnkhScreenDraftMutation(
  input: ApplyAnkhScreenDraftMutationInput,
): ApplyAnkhScreenDraftMutationResult {
  return applyAnkhValueDraftMutation(ANKH_AUTHORING_SCREEN_DRAFT_STRUCTURE, input, 'screen');
}
