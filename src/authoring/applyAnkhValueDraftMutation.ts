import { applyMutation, type StructureDescriptor } from '@ankhorage/structure';
import { isDeepEqual } from '@ankhorage/utility/object';

import type {
  ApplyAnkhMediaDraftMutationInput,
  ApplyAnkhMediaDraftMutationResult,
  ApplyAnkhScreenDraftMutationInput,
} from '../types/ankh-authoring-inputs.js';

import { isStructureMutation } from './isStructureMutation.js';
import { toStructureMutation } from './toStructureMutation.js';
import { toStructureValue } from './toStructureValue.js';

/*** Apply one ZORA-emitted mutation to a single-value host draft described by `structure`. */
export function applyAnkhValueDraftMutation(
  structure: StructureDescriptor,
  input: ApplyAnkhMediaDraftMutationInput | ApplyAnkhScreenDraftMutationInput,
  draftName: 'media' | 'screen',
): ApplyAnkhMediaDraftMutationResult {
  const { draft, request } = input;
  if (!isStructureMutation(request)) {
    return { reason: 'The request is not a Structure mutation.', status: 'rejected' };
  }
  if (!isDeepEqual(request.draftPath, draft.statePath)) {
    return {
      reason: `The request does not address the supplied ${draftName} draft.`,
      status: 'rejected',
    };
  }
  const applied = applyMutation(
    structure,
    toStructureValue(draft.value),
    toStructureMutation(request, request.path),
  );
  return applied.ok
    ? { status: 'updated', value: applied.value }
    : { reason: applied.diagnostic.message, status: 'rejected' };
}
