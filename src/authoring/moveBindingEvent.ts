import type {
  ComponentDataBinding,
  ComponentDataBindingRegistry,
  EventBinding,
  UiNode,
} from '@ankhorage/contracts';
import { readOwnProperty, withOwnProperty } from '@ankhorage/utility/object';

import { writeComponentDataBinding } from './writeComponentDataBinding.js';

/*** Immutably move one action within an event's explicitly ordered binding sequence. */
export function moveBindingEvent(
  registry: ComponentDataBindingRegistry,
  node: UiNode,
  eventName: string,
  sourceIndex: number,
  destinationIndex: number,
): ComponentDataBindingRegistry {
  const current = readOwnProperty<ComponentDataBinding>(registry, node.id);
  const events = current?.events;
  const bindings = events && readOwnProperty<readonly EventBinding[]>(events, eventName);
  if (
    !bindings ||
    !isEventIndex(bindings, sourceIndex) ||
    !isEventIndex(bindings, destinationIndex) ||
    sourceIndex === destinationIndex
  ) {
    return registry;
  }
  const nextBindings = moveEventBinding(bindings, sourceIndex, destinationIndex);
  return writeComponentDataBinding(registry, node, {
    ...current,
    events: withOwnProperty(events, eventName, nextBindings),
  });
}

/*** Move one event action while preserving every other action's relative order. */
function moveEventBinding(
  bindings: readonly EventBinding[],
  sourceIndex: number,
  destinationIndex: number,
): readonly EventBinding[] {
  const source = bindings.at(sourceIndex);
  if (!source) return bindings;
  const withoutSource = bindings.filter((_, index) => index !== sourceIndex);
  return [
    ...withoutSource.slice(0, destinationIndex),
    source,
    ...withoutSource.slice(destinationIndex),
  ];
}

/*** Check that an event action index addresses one member of its ordered binding sequence. */
function isEventIndex(bindings: readonly EventBinding[], index: number): boolean {
  return Number.isSafeInteger(index) && index >= 0 && index < bindings.length;
}
