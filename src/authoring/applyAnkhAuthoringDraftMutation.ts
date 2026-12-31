import { applyMutation, type StructureValue, validateValue } from '@ankhorage/structure';
import { isDeepEqual, isRecord, readOwnProperty } from '@ankhorage/utility/object';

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
  const target = {
    bindingCapabilities: authoringInputs.bindingCapabilities,
    node,
    registry: input.componentDataBindingRegistry,
    stateSources: authoringInputs.stateSources,
    theme: input.theme,
  };
  const described = createAnkhAuthoringDraftDescriptor(target, section, name, value);
  if (!described.ok) return rejected(described.reason);
  if (value === undefined) return rejected('The host has not supplied a draft value.');
  const applied = applyMutation(
    described.structure,
    toStructureValue(value),
    toStructureMutation(request, request.path),
    { resolveReference: described.resolveReference },
  );
  if (!applied.ok) return rejected(applied.diagnostic.message);
  // An ancestor replacement can carry fields the control itself cannot write, so check the result.
  // Only an event descriptor follows the result; the others are judged against the current draft.
  const resulting =
    section === 'eventBindings'
      ? createAnkhAuthoringDraftDescriptor(
          target,
          section,
          name,
          resultingSelection(value, applied.value),
        )
      : described;
  if (!resulting.ok) return rejected(resulting.reason);
  // Value rules judge the result against what the host drafted, not against the result itself.
  return validateResult({ ...resulting, accepts: described.accepts }, applied.value);
}

/*** Hold the changed draft to its structure and to the value rules a structure cannot express. */
function validateResult(
  described: Omit<
    Extract<ReturnType<typeof createAnkhAuthoringDraftDescriptor>, { readonly ok: true }>,
    'accepts'
  > & { readonly accepts: ((value: unknown) => boolean) | undefined },
  value: StructureValue,
): ApplyAnkhAuthoringDraftMutationResult {
  const validation = validateValue(described.accepted ?? described.structure, value, {
    resolveReference: described.resolveReference,
  });
  if (!validation.ok) {
    return rejected(validation.diagnostics.map(({ message }) => message).join(' '));
  }
  return described.accepts?.(value) === false
    ? rejected('The value does not match the published owner contract.')
    : { status: 'updated', value };
}

/***
 * Pair the capability a result selects with the input the draft already holds, so the result is held
 * to that capability's fields while existing expressions stay accepted.
 */
function resultingSelection(current: unknown, next: unknown) {
  const invocation = (draft: unknown, key: 'capability' | 'input'): unknown => {
    const target: unknown = isRecord(draft) ? readOwnProperty(draft, 'target') : undefined;
    return isRecord(target) ? readOwnProperty(target, key) : undefined;
  };
  const capability = invocation(next, 'capability');
  const input = invocation(current, 'input');
  return {
    target: {
      ...(capability === undefined ? {} : { capability }),
      ...(input === undefined ? {} : { input }),
    },
  };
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
