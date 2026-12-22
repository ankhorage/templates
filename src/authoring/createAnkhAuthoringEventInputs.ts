import type { ComponentDataBinding } from '@ankhorage/contracts';
import { readOwnProperty } from '@ankhorage/utility/object';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

import type {
  AnkhAuthoringInputFragment,
  AnkhAuthoringInputTarget,
} from '../types/ankh-authoring-inputs.js';

import { combineAnkhAuthoringInputs } from './combineAnkhAuthoringInputs.js';
import { createAnkhAuthoringDraftInput } from './createAnkhAuthoringDraftInput.js';
import { createAnkhAuthoringRequestInput } from './createAnkhAuthoringRequestInput.js';
import { createAnkhEventBindingDescriptor } from './createAnkhEventBindingDescriptor.js';

/*** Compose append inputs for published events and ordered controls for existing event actions. */
export function createAnkhAuthoringEventInputs(
  target: AnkhAuthoringInputTarget,
): AnkhAuthoringInputFragment {
  const component = ZORA_COMPONENT_META[target.node.type];
  const published = Object.keys({ ...component?.events, ...component?.bindings?.events });
  const bound =
    readOwnProperty<ComponentDataBinding>(target.registry, target.node.id)?.events ?? {};
  return combineAnkhAuthoringInputs([
    ...published.map((name) => appendInput(target, name)),
    ...Object.entries(bound).flatMap(([name, actions]) =>
      actions.flatMap((_, index) => actionInputs(target, name, index, actions.length)),
    ),
  ]);
}

/*** Edit one Contracts EventBinding draft whose target is limited to Runtime binding options. */
function appendInput(target: AnkhAuthoringInputTarget, name: string): AnkhAuthoringInputFragment {
  const identity = { name, operation: 'bindingEventAppend' } as const;
  const event = createAnkhEventBindingDescriptor(target.bindingCapabilities);
  if (!event) {
    return {
      bindings: {},
      inputs: [
        {
          ...identity,
          availability: 'unavailable',
          reason: 'The host has not supplied any bindable target capability.',
        },
      ],
      nodes: [],
    };
  }
  return createAnkhAuthoringDraftInput(target, {
    identity,
    nameKey: 'eventName',
    section: 'eventBindings',
    ...event,
    request: (binding) => ({
      bindingEventAppend: {
        id: `ankh-input-event-${encodeURIComponent(target.node.id)}-${encodeURIComponent(name)}`,
        label: `Append ${name} action`,
        input: {
          binding,
          eventName: { kind: 'literal', value: name },
          nodeId: { kind: 'literal', value: target.node.id },
          screenId: { kind: 'literal', value: target.screenId },
        },
      },
    }),
  });
}

/*** Compose removal and adjacent moves for one existing action without reordering the registry. */
function actionInputs(
  target: AnkhAuthoringInputTarget,
  name: string,
  index: number,
  length: number,
): readonly AnkhAuthoringInputFragment[] {
  const literal = (value: number | string) => ({ kind: 'literal', value }) as const;
  const id = `${encodeURIComponent(target.node.id)}-${encodeURIComponent(name)}-${index}`;
  const request = {
    eventName: literal(name),
    nodeId: literal(target.node.id),
    screenId: literal(target.screenId),
  };
  const remove = createAnkhAuthoringRequestInput(
    target,
    { index, name, operation: 'bindingEventRemove' },
    {
      bindingEventRemove: {
        id: `ankh-input-event-remove-${id}`,
        label: `Remove ${name} action ${index + 1}`,
        input: { ...request, index: literal(index) },
      },
    },
  );
  const moves = [index - 1, index + 1]
    .filter((destination) => destination >= 0 && destination < length)
    .map((destination) =>
      createAnkhAuthoringRequestInput(
        target,
        { index, name, operation: 'bindingEventMove' },
        {
          bindingEventMove: {
            id: `ankh-input-event-move-${id}-${destination}`,
            label: `Move ${name} action ${index + 1} ${destination < index ? 'up' : 'down'}`,
            input: {
              ...request,
              destinationIndex: literal(destination),
              sourceIndex: literal(index),
            },
          },
        },
      ),
    );
  return [remove, ...moves];
}
