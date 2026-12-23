import type { BindingExpression, ScreenRegistry } from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';
import { withOwnProperty } from '@ankhorage/utility/object';
import { projectStructure } from '@ankhorage/zora/structure-projection';

import { ANKH_AUTHORING_SCREEN_DRAFT_STRUCTURE } from '../constants/ankhAuthoringDraft.js';
import type {
  AnkhAuthoringInputFragment,
  AnkhAuthoringScreenDraftContext,
} from '../types/ankh-authoring-inputs.js';
import type {
  AnkhAuthoringMutationCapabilities,
  AnkhAuthoringMutationContext,
} from '../types/ankh-authoring.js';
import type { CreateBlankScreenInput } from '../types/component-authoring.js';

import { createAnkhAuthoringActionControl } from './createAnkhAuthoringActionControl.js';
import { toStructureValue } from './toStructureValue.js';

interface ScreenCreationInput {
  readonly mutationCapabilities?: AnkhAuthoringMutationCapabilities;
  readonly mutationContext?: AnkhAuthoringMutationContext;
  readonly statePaths: { readonly screenRegistry?: readonly string[] };
  readonly screenDraft?: AnkhAuthoringScreenDraftContext;
  readonly screenRegistry?: ScreenRegistry;
}

/***
 * Compose the blank screen draft controls and their separate submission. The request carries exactly
 * the `CreateBlankScreenInput` members beside the host context, for the host to apply with
 * `createScreen`. Without supplied authority and context no control is rendered.
 */
export function createAnkhScreenCreationInputs(
  input: ScreenCreationInput,
): AnkhAuthoringInputFragment {
  const { screenDraft: draft, mutationContext: context } = input;
  const capability = input.mutationCapabilities?.screenCreate;
  if (draft === undefined && capability === undefined) {
    return { bindings: {}, inputs: [], nodes: [] };
  }
  if (capability === undefined || context === undefined) {
    return unavailable(
      'The host has not supplied the matching manifest mutation capability and context.',
    );
  }
  if (input.screenRegistry === undefined || input.statePaths.screenRegistry === undefined) {
    return unavailable(
      'The owner has not supplied a screen registry value and Runtime state path.',
    );
  }
  if (draft === undefined) return unavailable('The host has not supplied a screen draft.');
  const projection = projectDraft(draft, context);
  if (!projection.ok) {
    return unavailable(projection.diagnostics.map(({ message }) => message).join(' '));
  }
  const submit = submission(capability, context, draft.statePath);
  return {
    bindings: withOwnProperty(projection.bindings, submit.node.id, submit.binding),
    inputs: [{ availability: 'available', operation: 'screenCreate' }],
    nodes: [projection.node, submit.node],
  };
}

/*** Project the host draft through ZORA and route its mutations back to the draft owner. */
function projectDraft(
  draft: AnkhAuthoringScreenDraftContext,
  context: AnkhAuthoringMutationContext,
) {
  return projectStructure({
    idPrefix: 'ankh-screen-draft',
    mode: 'edit',
    mutationCapability: draft.capability,
    mutationContext: {
      ...context.input,
      draftPath: { kind: 'literal', value: [...draft.statePath] },
    },
    presentation: {
      '': { label: 'Create blank screen' },
      id: { label: 'Screen ID' },
      name: { label: 'Name' },
      rootNodeId: { label: 'Root node ID' },
    },
    statePath: draft.statePath,
    structure: ANKH_AUTHORING_SCREEN_DRAFT_STRUCTURE,
    value: toStructureValue(draft.value),
  });
}

/*** Submit the current draft members as one `CreateBlankScreenInput` creation request. */
function submission(
  capability: Capability['id'],
  context: AnkhAuthoringMutationContext,
  statePath: readonly string[],
) {
  const field = (name: keyof CreateBlankScreenInput): BindingExpression => ({
    kind: 'state',
    path: { kind: 'literal', value: [...statePath, name] },
  });
  return createAnkhAuthoringActionControl({
    capability,
    id: 'ankh-screen-create',
    input: {
      ...context.input,
      id: field('id'),
      name: field('name'),
      rootNodeId: field('rootNodeId'),
    },
    label: 'Create screen',
  });
}

/*** Keep screen creation explicit when it lacks an owner input rather than rendering it. */
function unavailable(reason: string): AnkhAuthoringInputFragment {
  return {
    bindings: {},
    inputs: [{ availability: 'unavailable', operation: 'screenCreate', reason }],
    nodes: [],
  };
}
