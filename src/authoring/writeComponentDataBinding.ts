import type {
  ComponentDataBinding,
  ComponentDataBindingRegistry,
  UiNode,
} from '@ankhorage/contracts';
import { isEmptyRecord, withoutOwnProperty, withOwnProperty } from '@ankhorage/utility/object';

/*** Commit one component binding with normalized node identity, or drop its registry entry when no bindings remain. */
export function writeComponentDataBinding(
  registry: ComponentDataBindingRegistry,
  node: UiNode,
  value: Omit<ComponentDataBinding, 'componentId' | 'componentType'>,
): ComponentDataBindingRegistry {
  const binding: ComponentDataBinding = {
    ...value,
    componentId: node.id,
    componentType: node.type,
  };
  // An entry without props and events is removed so the registry stays canonical.
  return isEmptyRecord(binding.props ?? {}) && isEmptyRecord(binding.events ?? {})
    ? withoutOwnProperty(registry, node.id)
    : withOwnProperty(registry, node.id, binding);
}
