import type { BindingExpression, BindingInputMap } from '@ankhorage/contracts';
import { readOwnProperty } from '@ankhorage/utility/object';
import { projectStructure } from '@ankhorage/zora/structure-projection';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

import type {
  AnkhAuthoringDraftContext,
  AnkhAuthoringInputConfiguration,
  AnkhAuthoringInputFragment,
  AnkhAuthoringInputTarget,
} from '../types/ankh-authoring-inputs.js';
import type { AnkhAuthoringMutationActions } from '../types/ankh-authoring.js';

import { createAnkhAuthoringRequestInput } from './createAnkhAuthoringRequestInput.js';
import { resolveContractReference } from './resolveContractReference.js';
import { toStructureValue } from './toStructureValue.js';

interface DraftInput {
  readonly identity: {
    readonly name: string;
    readonly operation: AnkhAuthoringInputConfiguration['operation'];
  };
  readonly nameKey: 'eventName' | 'property' | 'propName';
  readonly section: 'eventBindings' | 'propBindings' | 'properties';
  readonly structure: StructureProjectionInput['structure'];
  readonly resolveReference?: StructureProjectionInput['resolveReference'];
  readonly request: (draft: BindingExpression) => AnkhAuthoringMutationActions;
}

/*** Project one host draft through ZORA and submit it with the matching operation request. */
export function createAnkhAuthoringDraftInput(
  target: AnkhAuthoringInputTarget,
  input: DraftInput,
): AnkhAuthoringInputFragment {
  const { draft } = target;
  if (draft === undefined) return unavailable(input, 'The host has not supplied draft context.');
  const { name } = input.identity;
  const value = readOwnProperty<unknown>(draft[input.section] ?? {}, name);
  if (value === undefined) return unavailable(input, 'The host has not supplied a draft value.');
  const statePath = [...draft.statePath, input.section, name];
  const submit = createAnkhAuthoringRequestInput(
    target,
    input.identity,
    input.request({ kind: 'state', path: { kind: 'literal', value: statePath } }),
  );
  const [button] = submit.nodes;
  if (!button) return submit;
  const projection = projectDraft(target, input, draft, statePath, value);
  if (!projection.ok) {
    return unavailable(input, projection.diagnostics.map(({ message }) => message).join(' '));
  }
  const id = `${button.id}-input`;
  return {
    bindings: { ...projection.bindings, ...submit.bindings },
    inputs: submit.inputs,
    nodes: [
      {
        id,
        type: 'View',
        children: [
          { id: `${id}-label`, type: 'Text', props: { text: name } },
          projection.node,
          button,
        ],
      },
    ],
  };
}

/*** Route ZORA's Structure mutations to the host draft owner, never to a manifest operation. */
function projectDraft(
  target: AnkhAuthoringInputTarget,
  input: DraftInput,
  draft: AnkhAuthoringDraftContext,
  statePath: readonly string[],
  value: unknown,
) {
  const { name, operation } = input.identity;
  const mutationContext: BindingInputMap = {
    ...target.mutationContext?.input,
    draftPath: { kind: 'literal', value: [...statePath] },
    nodeId: { kind: 'literal', value: target.node.id },
    screenId: { kind: 'literal', value: target.screenId },
    [input.nameKey]: { kind: 'literal', value: name },
  };
  return projectStructure({
    idPrefix: `ankh-draft-${operation}-${encodeURIComponent(target.node.id)}-${encodeURIComponent(name)}`,
    mode: 'edit',
    mutationCapability: draft.capability,
    mutationContext,
    presentation: { '': { label: name } },
    resolveReference: input.resolveReference ?? resolveContractReference,
    statePath,
    structure: input.structure,
    value: toStructureValue(value),
  });
}

/*** Keep a control that lacks an owner input explicit rather than rendering it. */
function unavailable(input: DraftInput, reason: string): AnkhAuthoringInputFragment {
  return {
    bindings: {},
    inputs: [{ ...input.identity, availability: 'unavailable', reason }],
    nodes: [],
  };
}
