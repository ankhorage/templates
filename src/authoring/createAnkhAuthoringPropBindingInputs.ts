import type { ComponentDataBinding } from '@ankhorage/contracts';
import { STRUCTURE_DESCRIPTOR } from '@ankhorage/contracts';
import { readOwnProperty } from '@ankhorage/utility/object';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

import type {
  AnkhAuthoringInputFragment,
  AnkhAuthoringInputTarget,
} from '../types/ankh-authoring-inputs.js';

import { combineAnkhAuthoringInputs } from './combineAnkhAuthoringInputs.js';
import { createAnkhAuthoringDraftInput } from './createAnkhAuthoringDraftInput.js';
import { createAnkhAuthoringRequestInput } from './createAnkhAuthoringRequestInput.js';

/*** Compose upsert inputs for bindable props and removal controls for existing prop bindings. */
export function createAnkhAuthoringPropBindingInputs(
  target: AnkhAuthoringInputTarget,
): AnkhAuthoringInputFragment {
  const bindable = ZORA_COMPONENT_META[target.node.type]?.bindings?.props ?? {};
  const bound = readOwnProperty<ComponentDataBinding>(target.registry, target.node.id)?.props ?? {};
  return combineAnkhAuthoringInputs([
    ...Object.keys(bindable).map((name) => upsertInput(target, name)),
    ...Object.keys(bound).map((name) => removeInput(target, name)),
  ]);
}

/*** Edit one complete Contracts PropBinding draft for a published bindable prop. */
function upsertInput(target: AnkhAuthoringInputTarget, name: string): AnkhAuthoringInputFragment {
  return createAnkhAuthoringDraftInput(target, {
    identity: { name, operation: 'bindingPropUpsert' },
    nameKey: 'propName',
    section: 'propBindings',
    structure: STRUCTURE_DESCRIPTOR.descriptors.PropBinding.descriptor,
    request: (binding) => ({
      bindingPropUpsert: {
        id: `ankh-input-prop-${encodeURIComponent(target.node.id)}-${encodeURIComponent(name)}`,
        label: `Bind ${name}`,
        input: {
          binding,
          nodeId: { kind: 'literal', value: target.node.id },
          propName: { kind: 'literal', value: name },
          screenId: { kind: 'literal', value: target.screenId },
        },
      },
    }),
  });
}

/*** Remove one existing prop binding by its canonical identity. */
function removeInput(target: AnkhAuthoringInputTarget, name: string): AnkhAuthoringInputFragment {
  return createAnkhAuthoringRequestInput(
    target,
    { name, operation: 'bindingPropRemove' },
    {
      bindingPropRemove: {
        id: `ankh-input-prop-remove-${encodeURIComponent(target.node.id)}-${encodeURIComponent(name)}`,
        label: `Remove ${name} binding`,
        input: {
          nodeId: { kind: 'literal', value: target.node.id },
          propName: { kind: 'literal', value: name },
          screenId: { kind: 'literal', value: target.screenId },
        },
      },
    },
  );
}
