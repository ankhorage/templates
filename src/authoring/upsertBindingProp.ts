import type {
  ComponentDataBinding,
  ComponentDataBindingRegistry,
  PropBinding,
  UiNode,
} from '@ankhorage/contracts';
import { readOwnProperty, withOwnProperty } from '@ankhorage/utility/object';

import { writeComponentDataBinding } from './writeComponentDataBinding.js';

/*** Immutably add or replace one prop binding while normalizing component identity in the manifest binding registry. */
export function upsertBindingProp(
  registry: ComponentDataBindingRegistry,
  node: UiNode,
  propName: string,
  binding: PropBinding,
): ComponentDataBindingRegistry {
  const current = readOwnProperty<ComponentDataBinding>(registry, node.id);
  return writeComponentDataBinding(registry, node, {
    ...current,
    props: withOwnProperty(current?.props ?? {}, propName, binding),
  });
}
