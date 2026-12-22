import type {
  AnkhAuthoringInputConfiguration,
  AnkhAuthoringInputFragment,
  AnkhAuthoringInputTarget,
} from '../types/ankh-authoring-inputs.js';
import type { AnkhAuthoringMutationActions } from '../types/ankh-authoring.js';

import { createAnkhAuthoringOperationActions } from './createAnkhAuthoringOperationActions.js';

/*** Turn one operation-specific request into a control through the canonical action gate. */
export function createAnkhAuthoringRequestInput(
  target: AnkhAuthoringInputTarget,
  identity: Pick<AnkhAuthoringInputConfiguration, 'index' | 'name' | 'operation'>,
  mutationActions: AnkhAuthoringMutationActions,
): AnkhAuthoringInputFragment {
  const composed = createAnkhAuthoringOperationActions(
    {
      mutationActions,
      ...(target.mutationCapabilities === undefined
        ? {}
        : { mutationCapabilities: target.mutationCapabilities }),
      ...(target.mutationContext === undefined ? {} : { mutationContext: target.mutationContext }),
    },
    { bindings: true, properties: true, screens: false },
  );
  const operation = composed.operations.find(
    (candidate) => candidate.operation === identity.operation,
  );
  return {
    bindings: composed.bindings,
    inputs: [
      {
        ...identity,
        availability: operation?.availability ?? 'unavailable',
        ...(operation?.reason === undefined ? {} : { reason: operation.reason }),
      },
    ],
    nodes: [...composed.nodes.properties, ...composed.nodes.bindings],
  };
}
