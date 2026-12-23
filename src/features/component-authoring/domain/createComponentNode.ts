import type { UiNode } from '@ankhorage/contracts';

import type {
  CreateComponentNodeInput,
  CreateComponentNodeResult,
} from '../../../types/component-authoring.js';
import { isValidManifestIdentity } from '../../../utils/isValidManifestIdentity.js';
import { readSupportedComponent } from '../utils/readSupportedComponent.js';

/***
 * Construct one unattached UiNode from a published component blueprint. The caller owns the node
 * identity and where the node is placed; blueprint defaults are copied, never shared.
 */
export function createComponentNode(input: CreateComponentNodeInput): CreateComponentNodeResult {
  if (!isValidManifestIdentity(input.id)) return { ok: false, reason: 'invalid-node-id' };
  const component = readSupportedComponent(input.type);
  if (component === undefined) return { ok: false, reason: 'unsupported-component' };
  const { defaultProps } = component.blueprint;
  const node: UiNode = {
    id: input.id,
    type: input.type,
    ...(defaultProps === undefined ? {} : { props: structuredClone({ ...defaultProps }) }),
  };
  return { ok: true, node };
}
