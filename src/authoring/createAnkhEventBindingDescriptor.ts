import { STRUCTURE_DESCRIPTOR } from '@ankhorage/contracts';
import { collectBindingCapabilityOptions } from '@ankhorage/runtime/bindings';
import type { StructureDescriptor } from '@ankhorage/structure';
import { isRecord, readOwnProperty } from '@ankhorage/utility/object';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

import {
  ANKH_AUTHORING_BINDING_INITIAL_VALUES,
  ANKH_AUTHORING_SEARCH_TARGET_CHOICES,
} from '../constants/ankhAuthoringBindingChoices.js';
import type { AnkhAuthoringInputTarget } from '../types/ankh-authoring-inputs.js';

import { createAnkhBindingSourceContract } from './createAnkhBindingSourceContract.js';
import { createAnkhEventInputDescriptor } from './createAnkhEventInputDescriptor.js';
import { createAnkhTargetCapabilityContract } from './createAnkhTargetCapabilityContract.js';
import { resolveContractReference } from './resolveContractReference.js';

const { BindingInvocation, BindingSearchProvider, EventBinding } = STRUCTURE_DESCRIPTOR.descriptors;

/***
 * Describe one EventBinding draft over the published target union. Invocations are narrowed to the
 * capabilities Runtime metadata offers as targets, and the draft's own input to the fields its
 * selected capability declares. Federated searches and continuations are selected through ZORA
 * choices. The accepted structure is the one a mutation result must satisfy.
 */
export function createAnkhEventBindingDescriptor(
  context: Pick<AnkhAuthoringInputTarget, 'bindingCapabilities' | 'stateSources'>,
  draft: unknown,
):
  | (Pick<Required<StructureProjectionInput>, 'presentation' | 'resolveReference' | 'structure'> & {
      readonly accepted: StructureProjectionInput['structure'];
      readonly accepts: (value: unknown) => boolean;
    })
  | undefined {
  if (context.bindingCapabilities === undefined) return undefined;
  const options = collectBindingCapabilityOptions(context.bindingCapabilities).filter(
    ({ capability }) => capability.binding.bindableAs.includes('target'),
  );
  const [first] = options;
  if (first === undefined) return undefined;
  const values = options.map(({ capability }) => capability.id);
  const published = BindingInvocation.descriptor;
  const invocation = {
    ...published,
    fields: { ...published.fields, capability: { value: { kind: 'enum', values } } },
  } as const;
  const input = selectedInput(options, draft, published.fields.input.value.value);
  const withInput = (map: StructureDescriptor | undefined): StructureDescriptor =>
    map === undefined
      ? EventBinding.descriptor
      : replaceInvocation({
          ...invocation,
          fields: { ...invocation.fields, input: { optional: true, value: map } },
        });
  const rules = createTargetRules(context, options, first.capability.id, draft);
  return {
    accepted: withInput(input?.accepted),
    accepts: rules.accepts,
    presentation: { ...rules.presentation, ...input?.presentation, target: rules.target },
    // Nested invocations keep the published input map: their capability is not the drafted one.
    resolveReference: (reference) => {
      const resolved = resolveContractReference(reference);
      return resolved === published ? invocation : resolved;
    },
    structure: withInput(input?.structure),
  };
}

/***
 * Hold everything a target names beside its own invocation capability: the choices it can switch
 * to, the capabilities it nests and the sources a search reads.
 */
function createTargetRules(
  context: Pick<AnkhAuthoringInputTarget, 'bindingCapabilities' | 'stateSources'>,
  options: ReturnType<typeof collectBindingCapabilityOptions>,
  capability: string,
  draft: unknown,
) {
  const sources = createAnkhBindingSourceContract(context, EventBinding.descriptor, draft, {
    ...ANKH_AUTHORING_BINDING_INITIAL_VALUES,
    [BindingSearchProvider.id]: { capability, fields: {}, id: '' },
  });
  const nested = createAnkhTargetCapabilityContract(
    options.map((option) => ({ label: option.label, value: option.capability.id })),
    draft,
  );
  return {
    // An invocation keeps its own input rules; its payload reads name no catalog source.
    accepts: (value: unknown) =>
      nested.accepts(value) && (hasTargetField(value, 'capability') || sources.accepts(value)),
    presentation: {
      ...(hasTargetField(draft, 'rules') ? sources.presentation : {}),
      ...nested.presentation,
    },
    target: {
      choices: [
        { label: 'Capability', initialValue: { capability } },
        ...ANKH_AUTHORING_SEARCH_TARGET_CHOICES,
      ],
    },
  };
}

/*** Swap the invocation variant of the published target union, keeping every other variant. */
function replaceInvocation(invocation: StructureDescriptor): StructureDescriptor {
  const event = EventBinding.descriptor;
  const union = event.fields.target.value;
  return {
    ...event,
    fields: {
      ...event.fields,
      target: {
        value: {
          ...union,
          variants: union.variants.map((variant) =>
            variant.id === BindingInvocation.id ? invocation : variant,
          ),
        },
      },
    },
  };
}

/*** Recognize the drafted target form by a field only that form declares. */
function hasTargetField(draft: unknown, field: 'capability' | 'rules'): boolean {
  const target: unknown = isRecord(draft) ? readOwnProperty(draft, 'target') : undefined;
  return isRecord(target) && Object.hasOwn(target, field);
}

/*** Describe the drafted input map only when the selected capability declares input fields. */
function selectedInput(
  options: ReturnType<typeof collectBindingCapabilityOptions>,
  draft: unknown,
  expression: StructureDescriptor,
) {
  const target: unknown = isRecord(draft) ? readOwnProperty(draft, 'target') : undefined;
  if (!isRecord(target)) return undefined;
  const selected: unknown = readOwnProperty(target, 'capability');
  const fields = options.find(({ capability }) => capability.id === selected)?.inputFields;
  return fields === undefined || fields.length === 0
    ? undefined
    : createAnkhEventInputDescriptor(fields, readOwnProperty(target, 'input'), expression);
}
