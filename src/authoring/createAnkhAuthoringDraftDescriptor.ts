import type { ComponentDataBinding } from '@ankhorage/contracts';
import { STRUCTURE_DESCRIPTOR } from '@ankhorage/contracts';
import { readOwnProperty } from '@ankhorage/utility/object';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';
import type { ZoraComponentPropSchema } from '@ankhorage/zora/metadata';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

import type {
  AnkhAuthoringDraftSection,
  AnkhAuthoringInputTarget,
} from '../types/ankh-authoring-inputs.js';

import { createAnkhEventBindingDescriptor } from './createAnkhEventBindingDescriptor.js';
import { resolveContractReference } from './resolveContractReference.js';

type DraftTarget = Pick<AnkhAuthoringInputTarget, 'bindingCapabilities' | 'node' | 'registry'>;

type DraftDescriptor =
  | { readonly ok: false; readonly reason: string }
  | {
      readonly ok: true;
      readonly resolveReference: NonNullable<StructureProjectionInput['resolveReference']>;
      readonly structure: StructureProjectionInput['structure'];
      readonly accepted?: StructureProjectionInput['structure'];
      readonly presentation?: StructureProjectionInput['presentation'];
    };

/***
 * Derive the one descriptor that both projects a draft and validates the mutations it emits. An event
 * descriptor follows the current draft value, because its input fields depend on the selection.
 */
export function createAnkhAuthoringDraftDescriptor(
  target: DraftTarget,
  section: AnkhAuthoringDraftSection,
  name: string,
  value: unknown,
): DraftDescriptor {
  switch (section) {
    case 'properties':
      return propertyDescriptor(target, name);
    case 'propBindings':
      return propBindingDescriptor(target, name);
    case 'eventBindings':
      return eventBindingDescriptor(target, name, value);
  }
}

/*** Gate one property on the same metadata and binding rules the update operation enforces. */
function propertyDescriptor(target: DraftTarget, name: string): DraftDescriptor {
  const component = ZORA_COMPONENT_META[target.node.type];
  const schema = component
    ? readOwnProperty<ZoraComponentPropSchema>(component.props, name)
    : undefined;
  if (!schema) return rejected(`ZORA publishes no property "${name}" for "${target.node.type}".`);
  if (schema.authoring?.authority !== 'instance') {
    return rejected('The property is not instance-authorable.');
  }
  const bound = readOwnProperty<ComponentDataBinding>(target.registry, target.node.id)?.props;
  if (bound && readOwnProperty(bound, name)) {
    return rejected('The property is bound and cannot be replaced with a literal.');
  }
  const structure = propertyStructure(schema);
  return structure
    ? { ok: true, resolveReference: resolveContractReference, structure }
    : rejected(`The instance property update contract does not accept "${schema.type}" values.`);
}

/*** Describe only the literal types accepted by the instance property update operation. */
function propertyStructure(
  schema: ZoraComponentPropSchema,
): StructureProjectionInput['structure'] | undefined {
  if (schema.type === 'boolean' || schema.type === 'number') {
    return { kind: 'scalar', type: schema.type };
  }
  if (schema.type === 'enum') {
    return schema.enum ? { kind: 'enum', values: schema.enum } : undefined;
  }
  if (schema.type !== 'string') return undefined;
  const values = schema.enum?.filter((value) => typeof value === 'string');
  return values ? { kind: 'enum', values } : { kind: 'scalar', type: 'string' };
}

/*** Describe a PropBinding draft only for a published bindable prop. */
function propBindingDescriptor(target: DraftTarget, name: string): DraftDescriptor {
  const bindable = ZORA_COMPONENT_META[target.node.type]?.bindings?.props ?? {};
  return Object.hasOwn(bindable, name)
    ? {
        ok: true,
        resolveReference: resolveContractReference,
        structure: STRUCTURE_DESCRIPTOR.descriptors.PropBinding.descriptor,
      }
    : rejected(`ZORA publishes no bindable prop "${name}" for "${target.node.type}".`);
}

/*** Describe an EventBinding draft only for a published event with a Runtime-offered target. */
function eventBindingDescriptor(
  target: DraftTarget,
  name: string,
  value: unknown,
): DraftDescriptor {
  const component = ZORA_COMPONENT_META[target.node.type];
  if (!Object.hasOwn({ ...component?.events, ...component?.bindings?.events }, name)) {
    return rejected(`ZORA publishes no event "${name}" for "${target.node.type}".`);
  }
  const event = createAnkhEventBindingDescriptor(target.bindingCapabilities, value);
  return event
    ? { ok: true, ...event }
    : rejected('The host has not supplied any bindable target capability.');
}

/*** Explain why no draft of this identity can be edited. */
function rejected(reason: string): DraftDescriptor {
  return { ok: false, reason };
}
