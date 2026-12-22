import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';
import type { ZoraComponentPropSchema } from '@ankhorage/zora/metadata';

import type {
  AnkhAuthoringInputFragment,
  AnkhAuthoringInputTarget,
} from '../types/ankh-authoring-inputs.js';

import { combineAnkhAuthoringInputs } from './combineAnkhAuthoringInputs.js';
import { createAnkhAuthoringDraftInput } from './createAnkhAuthoringDraftInput.js';

/*** Compose one instance-property input for every property the selected component publishes. */
export function createAnkhAuthoringPropertyInputs(
  target: AnkhAuthoringInputTarget,
): AnkhAuthoringInputFragment {
  const component = ZORA_COMPONENT_META[target.node.type];
  if (!component) {
    return unavailable(`ZORA publishes no component "${target.node.type}".`);
  }
  return combineAnkhAuthoringInputs(
    Object.entries(component.props).map(([name, schema]) => propertyInput(target, name, schema)),
  );
}

/*** Compose one property control; the draft descriptor decides whether it is editable. */
function propertyInput(
  target: AnkhAuthoringInputTarget,
  name: string,
  schema: ZoraComponentPropSchema,
): AnkhAuthoringInputFragment {
  const literal = (value: string) => ({ kind: 'literal', value }) as const;
  return createAnkhAuthoringDraftInput(target, {
    identity: { name, operation: 'instancePropertyUpdate' },
    section: 'properties',
    request: (value) => ({
      instancePropertyUpdate: {
        id: `ankh-input-property-${encodeURIComponent(target.node.id)}-${encodeURIComponent(name)}`,
        label: `Update ${schema.label ?? name}`,
        input: {
          nodeId: literal(target.node.id),
          property: literal(name),
          screenId: literal(target.screenId),
          value,
        },
      },
    }),
  });
}

/*** Report one property control that must not be rendered. */
function unavailable(reason: string): AnkhAuthoringInputFragment {
  return {
    bindings: {},
    inputs: [
      {
        availability: 'unavailable',
        operation: 'instancePropertyUpdate',
        reason,
      },
    ],
    nodes: [],
  };
}
