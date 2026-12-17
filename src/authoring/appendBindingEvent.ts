import type {
  ComponentDataBinding,
  ComponentDataBindingRegistry,
  EventBinding,
  UiNode,
} from '@ankhorage/contracts';
import { readOwnProperty, withOwnProperty } from '@ankhorage/utility/object';

import { writeComponentDataBinding } from './writeComponentDataBinding.js';

/*** Immutably append an event binding without replacing independently authored actions for that event. */
export function appendBindingEvent(
  registry: ComponentDataBindingRegistry,
  node: UiNode,
  eventName: string,
  binding: EventBinding,
): ComponentDataBindingRegistry {
  const current = readOwnProperty<ComponentDataBinding>(registry, node.id);
  const events = current?.events ?? {};
  return writeComponentDataBinding(registry, node, {
    ...current,
    events: withOwnProperty(events, eventName, [
      ...(readOwnProperty<readonly EventBinding[]>(events, eventName) ?? []),
      binding,
    ]),
  });
}
