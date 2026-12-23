import type { UiNode } from '@ankhorage/contracts';
import { readOwnProperty } from '@ankhorage/utility/object';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

import type { ManifestUiNodeAuthoringDiagnostic } from '../types/manifest-authoring.js';

import { listUiNodeLists, type UiNodeListLocation } from './ui-node-lists.js';

type ComponentMeta = (typeof ZORA_COMPONENT_META)[string];
type PlacementDiagnostic = Pick<ManifestUiNodeAuthoringDiagnostic, 'code' | 'message' | 'nodeId'>;

/*** Check one parent and child relationship against published component metadata. */
export function getPlacementDiagnostic(
  parent: UiNode,
  location: UiNodeListLocation,
  child: UiNode,
): PlacementDiagnostic | undefined {
  const parentMeta = readOwnProperty<ComponentMeta>(ZORA_COMPONENT_META, parent.type);
  const childMeta = readOwnProperty<ComponentMeta>(ZORA_COMPONENT_META, child.type);
  if (!parentMeta) return unknownComponent(parent);
  if (!childMeta) return unknownComponent(child);
  const allowed = getAllowedChildren(parentMeta, location);
  if (childMeta.directManifestNode && allowed?.includes(child.type)) return undefined;
  const target = location.kind === 'slot' ? `${parent.type} slot "${location.slot}"` : parent.type;
  return {
    code: 'unsupported-placement',
    message: `Component "${child.type}" cannot be placed in ${target}.`,
    nodeId: child.id,
  };
}

/*** Check every parent and child relationship inside an explicitly supplied subtree. */
export function getSubtreeDiagnostic(node: UiNode): PlacementDiagnostic | undefined {
  return listUiNodeLists(node)
    .flatMap(({ location, nodes }) =>
      nodes.map(
        (child) => getPlacementDiagnostic(node, location, child) ?? getSubtreeDiagnostic(child),
      ),
    )
    .find((diagnostic) => diagnostic !== undefined);
}

/*** Select the component types accepted by one list; undeclared slots accept nothing. */
function getAllowedChildren(
  meta: ComponentMeta,
  location: UiNodeListLocation,
): readonly string[] | undefined {
  if (location.kind !== 'slot') return meta.allowedChildren;
  // Default children are addressed without a slot name, never as `slots.children`.
  if (location.slot === 'children' || !meta.slots) return undefined;
  const slot = readOwnProperty<NonNullable<ComponentMeta['slots']>[string]>(
    meta.slots,
    location.slot,
  );
  return slot && (slot.allowedChildren ?? meta.allowedChildren);
}

/*** Describe a node whose component is not published. */
function unknownComponent(node: UiNode): PlacementDiagnostic {
  return {
    code: 'unknown-component',
    message: `Node "${node.id}" uses unknown component "${node.type}".`,
    nodeId: node.id,
  };
}
