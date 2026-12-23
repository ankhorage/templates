import type {
  CreateBlankScreenInput,
  CreateBlankScreenSpecResult,
} from '../../../types/component-authoring.js';
import { isValidManifestIdentity } from '../../../utils/isValidManifestIdentity.js';
import { createComponentNode } from '../../component-authoring/domain/createComponentNode.js';

/*** Construct an unattached ScreenSpec whose root is the published Screen blueprint. */
export function createBlankScreenSpec(input: CreateBlankScreenInput): CreateBlankScreenSpecResult {
  if (!isValidManifestIdentity(input.id)) return { ok: false, reason: 'invalid-screen-id' };
  if (input.name.trim().length === 0) return { ok: false, reason: 'invalid-screen-name' };
  const root = createComponentNode({ id: input.rootNodeId, type: 'Screen' });
  if (!root.ok) return root;
  return { ok: true, screen: { id: input.id, name: input.name, root: root.node } };
}
