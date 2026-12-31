import { STRUCTURE_DESCRIPTOR } from '@ankhorage/contracts';
import type { StructureValue } from '@ankhorage/structure';
import { isRecord, readOwnProperty } from '@ankhorage/utility/object';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

import { collectAnkhBindingPositions } from './collectAnkhBindingPositions.js';
import { toStructureValue } from './toStructureValue.js';

type Presentation = NonNullable<StructureProjectionInput['presentation']>;

const { BindingEventCollectionItemInvocation, BindingSearchProvider, EventBinding } =
  STRUCTURE_DESCRIPTOR.descriptors;

/***
 * Hold the capabilities an event target invokes beside its own, such as search providers, to the
 * host's target capabilities. A capability the draft already invokes is kept.
 */
export function createAnkhTargetCapabilityContract(
  targets: readonly { readonly label: string; readonly value: string }[],
  draft: unknown,
): {
  readonly presentation: Presentation;
  readonly accepts: (value: unknown) => boolean;
} {
  const drafted = draft === undefined ? [] : listInvocations(toStructureValue(draft));
  return {
    accepts: (value) =>
      listInvocations(toStructureValue(value)).every(
        ({ capability }) =>
          drafted.some((known) => known.capability === capability) ||
          targets.some((target) => target.value === capability),
      ),
    presentation: Object.fromEntries(
      drafted.map(({ capability, path }) => [
        path.map(encodeURIComponent).join('/'),
        {
          options: targets.some(({ value }) => value === capability)
            ? targets
            : [...targets, { label: capability, value: capability }],
        },
      ]),
    ),
  };
}

/*** List the nested capability invocations of one event draft with their value paths. */
function listInvocations(
  value: StructureValue,
): readonly { readonly capability: string; readonly path: readonly string[] }[] {
  return collectAnkhBindingPositions(EventBinding.descriptor, value).flatMap((position) => {
    const { definition, path } = position;
    if (
      (definition !== BindingSearchProvider.id &&
        definition !== BindingEventCollectionItemInvocation.id) ||
      !isRecord(position.value)
    ) {
      return [];
    }
    const capability = readOwnProperty<StructureValue>(position.value, 'capability');
    return typeof capability === 'string' ? [{ capability, path: [...path, 'capability'] }] : [];
  });
}
