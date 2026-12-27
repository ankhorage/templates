import type {
  AnkhAuthoringInputConfiguration,
  AnkhAuthoringInputFragment,
  AnkhAuthoringInputTarget,
} from '../types/ankh-authoring-inputs.js';

import type { CreateAnkhAuthoringConfigurationInput } from './createAnkhAuthoringConfiguration.js';
import { createAnkhAuthoringEventInputs } from './createAnkhAuthoringEventInputs.js';
import { createAnkhAuthoringPropBindingInputs } from './createAnkhAuthoringPropBindingInputs.js';
import { createAnkhAuthoringPropertyInputs } from './createAnkhAuthoringPropertyInputs.js';
import { listMediaAssets } from './listMediaAssets.js';

const INPUT_OPERATIONS = [
  'instancePropertyUpdate',
  'bindingPropUpsert',
  'bindingPropRemove',
  'bindingEventAppend',
  'bindingEventRemove',
  'bindingEventMove',
] as const;

/*** Compose property and binding controls once the selected node and both owner surfaces exist. */
export function createAnkhAuthoringInputs(
  input: CreateAnkhAuthoringConfigurationInput,
  projections: { readonly bindings: boolean; readonly properties: boolean },
): {
  readonly bindingNodes: AnkhAuthoringInputFragment['nodes'];
  readonly bindings: AnkhAuthoringInputFragment['bindings'];
  readonly inputs: readonly AnkhAuthoringInputConfiguration[];
  readonly propertyNodes: AnkhAuthoringInputFragment['nodes'];
} {
  const { authoringInputs, componentDataBindingRegistry: registry, uiNode: node } = input;
  if (authoringInputs === undefined) return empty([]);
  if (!node || !registry || !projections.bindings || !projections.properties) {
    return empty(
      INPUT_OPERATIONS.map((operation) => ({
        availability: 'unavailable',
        operation,
        reason:
          'The owner has not supplied the selected UiNode and binding registry with Runtime state paths.',
      })),
    );
  }
  const target: AnkhAuthoringInputTarget = {
    bindingCapabilities: authoringInputs.bindingCapabilities,
    stateSources: authoringInputs.stateSources,
    draft: authoringInputs.draft,
    mutationCapabilities: input.mutationCapabilities,
    mutationContext: input.mutationContext,
    mediaAssets: input.mediaManifest && listMediaAssets(input.mediaManifest),
    node,
    registry,
    screenId: authoringInputs.screenId,
    theme: input.theme,
  };
  const properties = createAnkhAuthoringPropertyInputs(target);
  const props = createAnkhAuthoringPropBindingInputs(target);
  const events = createAnkhAuthoringEventInputs(target);
  return {
    bindingNodes: [...props.nodes, ...events.nodes],
    bindings: { ...properties.bindings, ...props.bindings, ...events.bindings },
    inputs: [...properties.inputs, ...props.inputs, ...events.inputs],
    propertyNodes: properties.nodes,
  };
}

/*** Render no controls while retaining any explicit unavailable states. */
function empty(inputs: readonly AnkhAuthoringInputConfiguration[]) {
  return { bindingNodes: [], bindings: {}, inputs, propertyNodes: [] };
}
