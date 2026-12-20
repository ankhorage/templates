import type {
  ComponentDataBinding,
  ComponentDataBindingRegistry,
  EventBinding,
  UiNode,
} from '@ankhorage/contracts';
import { readOwnProperty, withoutOwnProperty } from '@ankhorage/utility/object';

import { writeComponentDataBinding } from './writeComponentDataBinding.js';

/*** Immutably remove one indexed event action while retaining the remaining ordered event sequence. */
export function removeBindingEvent(
  registry: ComponentDataBindingRegistry,
  node: UiNode,
  eventName: string,
  index: number,
): ComponentDataBindingRegistry {
  const current = readOwnProperty<ComponentDataBinding>(registry, node.id);
  const events = current?.events;
  const bindings = events && readOwnProperty<readonly EventBinding[]>(events, eventName);
  if (!bindings || !isEventIndex(bindings, index)) return registry;
  if (bindings.length === 1 && Object.keys(events).length === 1) {
    const { events: _events, ...withoutEvents } = current;
    return writeComponentDataBinding(registry, node, withoutEvents);
  }
  const nextEvents =
    bindings.length === 1
      ? withoutOwnProperty(events, eventName)
      : { ...events, [eventName]: bindings.filter((_, bindingIndex) => bindingIndex !== index) };
  return writeComponentDataBinding(registry, node, { ...current, events: nextEvents });
}

/*** Check that an event action index addresses one member of its ordered binding sequence. */
function isEventIndex(bindings: readonly EventBinding[], index: number): boolean {
  return Number.isSafeInteger(index) && index >= 0 && index < bindings.length;
}
