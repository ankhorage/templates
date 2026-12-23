import { STRUCTURE_DESCRIPTOR } from '@ankhorage/contracts';
import { collectBindingCapabilityOptions } from '@ankhorage/runtime/bindings';
import type { StructureDescriptor } from '@ankhorage/structure';
import { isRecord, readOwnProperty } from '@ankhorage/utility/object';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

import type { AnkhAuthoringInputContext } from '../types/ankh-authoring-inputs.js';

import { createAnkhEventInputDescriptor } from './createAnkhEventInputDescriptor.js';
import { resolveContractReference } from './resolveContractReference.js';

/***
 * Narrow the published invocation target to the capabilities Runtime metadata offers, and the
 * draft's own target input to the fields its selected capability declares. The accepted structure
 * is the one a mutation result must satisfy.
 */
export function createAnkhEventBindingDescriptor(
  catalogs: AnkhAuthoringInputContext['bindingCapabilities'],
  draft: unknown,
):
  | (Pick<Required<StructureProjectionInput>, 'presentation' | 'resolveReference' | 'structure'> & {
      readonly accepted: StructureProjectionInput['structure'];
    })
  | undefined {
  if (catalogs === undefined) return undefined;
  const options = collectBindingCapabilityOptions(catalogs);
  if (options.length === 0) return undefined;
  const values = options.map(({ capability }) => capability.id);
  const published = STRUCTURE_DESCRIPTOR.descriptors.BindingInvocation.descriptor;
  const invocation = {
    ...published,
    fields: { ...published.fields, capability: { value: { kind: 'enum', values } } },
  } as const;
  const input = selectedInput(options, draft, published.fields.input.value.value);
  const event = STRUCTURE_DESCRIPTOR.descriptors.EventBinding.descriptor;
  const withInput = (map: StructureDescriptor): StructureDescriptor => ({
    ...event,
    fields: {
      ...event.fields,
      target: {
        value: {
          ...invocation,
          fields: { ...invocation.fields, input: { optional: true, value: map } },
        },
      },
    },
  });
  return {
    accepted: input === undefined ? event : withInput(input.accepted),
    presentation: input?.presentation ?? {},
    // Nested invocations keep the published input map: their capability is not the drafted one.
    resolveReference: (reference) => {
      const resolved = resolveContractReference(reference);
      return resolved === published ? invocation : resolved;
    },
    structure: input === undefined ? event : withInput(input.structure),
  };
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
