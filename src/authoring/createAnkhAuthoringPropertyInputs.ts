import type { ComponentDataBinding } from '@ankhorage/contracts';
import { readOwnProperty } from '@ankhorage/utility/object';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';
import type { ZoraComponentPropSchema } from '@ankhorage/zora/metadata';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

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

/*** Gate one property on the same metadata and binding rules the update operation enforces. */
function propertyInput(
  target: AnkhAuthoringInputTarget,
  name: string,
  schema: ZoraComponentPropSchema,
): AnkhAuthoringInputFragment {
  if (schema.authoring?.authority !== 'instance') {
    return unavailable('The property is not instance-authorable.', name);
  }
  const bound = readOwnProperty<ComponentDataBinding>(target.registry, target.node.id)?.props;
  if (bound && readOwnProperty(bound, name)) {
    return unavailable('The property is bound and cannot be replaced with a literal.', name);
  }
  const structure = propertyStructure(schema);
  if (!structure) {
    return unavailable(
      `The instance property update contract does not accept "${schema.type}" values.`,
      name,
    );
  }
  const literal = (value: string) => ({ kind: 'literal', value }) as const;
  return createAnkhAuthoringDraftInput(target, {
    identity: { name, operation: 'instancePropertyUpdate' },
    nameKey: 'property',
    section: 'properties',
    structure,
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

/*** Describe only the scalar literal types accepted by the instance property update operation. */
function propertyStructure(
  schema: ZoraComponentPropSchema,
): StructureProjectionInput['structure'] | undefined {
  if (schema.type === 'boolean' || schema.type === 'number') {
    return { kind: 'scalar', type: schema.type };
  }
  if (schema.type !== 'string') return undefined;
  const values = schema.enum?.filter((value) => typeof value === 'string');
  return values ? { kind: 'enum', values } : { kind: 'scalar', type: 'string' };
}

/*** Report one property control that must not be rendered. */
function unavailable(reason: string, name?: string): AnkhAuthoringInputFragment {
  return {
    bindings: {},
    inputs: [
      {
        availability: 'unavailable',
        operation: 'instancePropertyUpdate',
        ...(name === undefined ? {} : { name }),
        reason,
      },
    ],
    nodes: [],
  };
}
