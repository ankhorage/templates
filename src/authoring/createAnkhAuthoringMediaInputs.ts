import { type ComponentDataBinding, isMediaAssetReference } from '@ankhorage/contracts';
import { readOwnProperty } from '@ankhorage/utility/object';
import type { ZoraComponentPropSchema } from '@ankhorage/zora/metadata';

import type {
  AnkhAuthoringInputFragment,
  AnkhAuthoringInputTarget,
} from '../types/ankh-authoring-inputs.js';

import { combineAnkhAuthoringInputs } from './combineAnkhAuthoringInputs.js';
import { createAnkhAuthoringRequestInput } from './createAnkhAuthoringRequestInput.js';
import { createMediaAssetReference } from './createMediaAssetReference.js';
import { createPropertyContract } from './createPropertyContract.js';

/***
 * Compose one immediate instance-property update per compatible media asset, and one removal while
 * the node holds a media reference. No draft is involved, so a property without a value is
 * assignable.
 */
export function createAnkhAuthoringMediaInputs(
  target: AnkhAuthoringInputTarget,
  name: string,
  schema: ZoraComponentPropSchema,
): AnkhAuthoringInputFragment {
  const bound = readOwnProperty<ComponentDataBinding>(target.registry, target.node.id)?.props;
  if (bound && readOwnProperty(bound, name)) {
    return unavailable(name, 'The property is bound and cannot be replaced with a literal.');
  }
  if (!target.mediaAssets) return unavailable(name, 'The host has not supplied a media manifest.');
  const contract = createPropertyContract(schema, [], target.mediaAssets);
  const current = readOwnProperty<unknown>(target.node.props ?? {}, name);
  const label = schema.label ?? name;
  const assignments = target.mediaAssets
    .map((asset) => ({ asset, value: createMediaAssetReference(asset.id) }))
    .filter(({ value }) => contract?.accepts(value, current))
    .map(({ asset, value }) => ({
      id: `set-${encodeURIComponent(asset.id)}`,
      label: `Set ${label} to ${asset.name} (${asset.id})`,
      value: { ...value },
    }));
  const removals = isMediaAssetReference(current)
    ? [{ id: 'remove', label: `Remove ${label}`, value: null }]
    : [];
  const actions = [...assignments, ...removals];
  if (actions.length === 0) return unavailable(name, 'No compatible media asset is registered.');
  const literal = <TValue>(value: TValue) => ({ kind: 'literal', value }) as const;
  return combineAnkhAuthoringInputs(
    actions.map((action, index) =>
      createAnkhAuthoringRequestInput(
        target,
        { index, name, operation: 'instancePropertyUpdate' },
        {
          instancePropertyUpdate: {
            id: `ankh-input-property-${encodeURIComponent(target.node.id)}-${encodeURIComponent(name)}-${action.id}`,
            label: action.label,
            input: {
              nodeId: literal(target.node.id),
              property: literal(name),
              screenId: literal(target.screenId),
              value: literal(action.value),
            },
          },
        },
      ),
    ),
  );
}

/*** Report one media property that must not offer an action. */
function unavailable(name: string, reason: string): AnkhAuthoringInputFragment {
  return {
    bindings: {},
    inputs: [{ availability: 'unavailable', name, operation: 'instancePropertyUpdate', reason }],
    nodes: [],
  };
}
