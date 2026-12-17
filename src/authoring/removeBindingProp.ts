import type {
  ComponentDataBinding,
  ComponentDataBindingRegistry,
  PropBinding,
  UiNode,
} from '@ankhorage/contracts';
import { readOwnProperty, withoutOwnProperty } from '@ankhorage/utility/object';

import { writeComponentDataBinding } from './writeComponentDataBinding.js';

/*** Immutably remove one prop binding and delete an otherwise empty component registry entry; an unbound property returns the registry unchanged. */
export function removeBindingProp(
  registry: ComponentDataBindingRegistry,
  node: UiNode,
  propName: string,
): ComponentDataBindingRegistry {
  const current = readOwnProperty<ComponentDataBinding>(registry, node.id);
  if (!current?.props || !readOwnProperty<PropBinding>(current.props, propName)) return registry;
  return writeComponentDataBinding(registry, node, {
    ...current,
    props: withoutOwnProperty(current.props, propName),
  });
}
