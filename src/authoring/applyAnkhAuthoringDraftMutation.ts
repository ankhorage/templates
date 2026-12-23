import { applyMutation } from '@ankhorage/structure';
import { isDeepEqual, readOwnProperty } from '@ankhorage/utility/object';

import { ANKH_AUTHORING_DRAFT_NAME_KEYS } from '../constants/ankhAuthoringDraft.js';
import type {
  AnkhAuthoringDraftSection,
  ApplyAnkhAuthoringDraftMutationInput,
  ApplyAnkhAuthoringDraftMutationResult,
} from '../types/ankh-authoring-inputs.js';

import { createAnkhAuthoringDraftDescriptor } from './createAnkhAuthoringDraftDescriptor.js';
import { isStructureMutation } from './isStructureMutation.js';
import { toStructureMutation } from './toStructureMutation.js';
import { toStructureValue } from './toStructureValue.js';

/***
 * Apply one ZORA-emitted draft mutation with the descriptor its control was projected from. The host
 * keeps the draft: nothing is stored here, and manifest submission stays with the operation requests.
 */
export function applyAnkhAuthoringDraftMutation(
  input: ApplyAnkhAuthoringDraftMutationInput,
): ApplyAnkhAuthoringDraftMutationResult {
  const { authoringInputs, request, uiNode: node } = input;
  const { draft, screenId } = authoringInputs;
  if (draft === undefined) return rejected('The host has not supplied draft context.');
  if (!isStructureMutation(request)) return rejected('The request is not a Structure mutation.');
  if (request.nodeId !== node.id || request.screenId !== screenId) {
    return rejected('The request targets a different screen or node.');
  }
  const section = draftSection(request.draftPath.at(-2));
  if (section === undefined) return rejected('The request does not address a draft.');
  const { [section]: nameKey } = ANKH_AUTHORING_DRAFT_NAME_KEYS;
  const name = readOwnProperty<string>(request, nameKey);
  if (
    typeof name !== 'string' ||
    !isDeepEqual(request.draftPath, [...draft.statePath, section, name])
  ) {
    return rejected('The request does not address a draft of the supplied context.');
  }
  const value = readOwnProperty<unknown>(readOwnProperty(draft, section) ?? {}, name);
  const described = createAnkhAuthoringDraftDescriptor(
    {
      bindingCapabilities: authoringInputs.bindingCapabilities,
      node,
      registry: input.componentDataBindingRegistry,
    },
    section,
    name,
    value,
  );
  if (!described.ok) return rejected(described.reason);
  if (value === undefined) return rejected('The host has not supplied a draft value.');
  const applied = applyMutation(
    described.structure,
    toStructureValue(value),
    toStructureMutation(request, request.path),
    { resolveReference: described.resolveReference },
  );
  return applied.ok
    ? { status: 'updated', value: applied.value }
    : rejected(applied.diagnostic.message);
}

/*** Recognize the draft collections a control can address. */
function draftSection(segment: string | undefined): AnkhAuthoringDraftSection | undefined {
  return segment === 'eventBindings' || segment === 'propBindings' || segment === 'properties'
    ? segment
    : undefined;
}

/*** Report a mutation that leaves the host draft unchanged. */
function rejected(reason: string): ApplyAnkhAuthoringDraftMutationResult {
  return { reason, status: 'rejected' };
}
