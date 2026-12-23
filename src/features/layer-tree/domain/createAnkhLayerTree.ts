import {
  type ComponentDataBinding,
  type ComponentDataBindingRegistry,
  parseAppManifest,
  type ScreenSpec,
  type UiNode,
} from '@ankhorage/contracts';
import { readOwnProperty } from '@ankhorage/utility/object';
import type { TreeItemNode } from '@ankhorage/zora';

import { createAnkhAuthoringActionControl } from '../../../authoring/createAnkhAuthoringActionControl.js';
import { moveManifestUiNode } from '../../../authoring/move-manifest-ui-node.js';
import { removeManifestUiNode } from '../../../authoring/remove-manifest-ui-node.js';
import { listUiNodeLists, type UiNodeListLocation } from '../../../authoring/ui-node-lists.js';
import { collectUiNodeIds, findUiNodePosition } from '../../../authoring/ui-node-mutation.js';
import type {
  AnkhLayerTree,
  AnkhLayerTreeOperation,
  AnkhLayerTreeRequest,
  CreateAnkhLayerTreeInput,
} from '../../../types/layer-tree.js';
import type { MoveManifestUiNodeInput } from '../../../types/manifest-authoring.js';
import { toLiteralBindingInput } from '../../../utils/toLiteralBindingInput.js';

const LAYER_TREE_ID = 'ankh-layer-tree';

/*** One operation with the control that submits it, present only while it is available. */
interface LayerOperation {
  readonly state: AnkhLayerTreeOperation;
  readonly control?: ReturnType<typeof createAnkhAuthoringActionControl>;
}

/***
 * Compose the layer tree of one screen as manifest nodes and bindings. ZORA's `TreeView` shows every
 * child branch under its canonical node identity, and the host owns selection and expansion. Move and
 * remove controls submit the published mutation inputs for the single selected node, and are offered
 * only when the host supplies the authority and the mutation accepts them.
 */
export function createAnkhLayerTree(input: CreateAnkhLayerTreeInput): AnkhLayerTree {
  const parsed = parseAppManifest(input.manifest);
  if (!parsed.ok) return unavailable(parsed.message);
  const screen = readOwnProperty<ScreenSpec>(parsed.manifest.screens, input.screenId);
  if (!screen) return unavailable(`Screen "${input.screenId}" is missing or stale.`);
  const nodeIds = collectUiNodeIds(screen.root);
  if (new Set(nodeIds).size !== nodeIds.length) {
    return unavailable('The screen repeats a node identity, so its layers cannot be addressed.');
  }

  const operations = createOperations(input, screen.root, nodeIds);
  const controls = operations.flatMap(({ control }) => (control ? [control] : []));
  const tree = createTree(input, screen.root);
  return {
    availability: 'available',
    bindings: toBindingRegistry([tree, ...controls]),
    node: {
      id: LAYER_TREE_ID,
      type: 'View',
      children: [
        tree.node,
        ...(controls.length === 0
          ? []
          : [
              {
                id: `${LAYER_TREE_ID}-actions`,
                type: 'View',
                children: controls.map(({ node }) => node),
              },
            ]),
      ],
    },
    operations: operations.map(({ state }) => state),
  };
}

/*** Show the screen hierarchy and hand selection and expansion changes to the host. */
function createTree(
  { expandedIds, expansion, selectedIds, selection }: CreateAnkhLayerTreeInput,
  root: UiNode,
): { readonly binding: ComponentDataBinding; readonly node: UiNode } {
  const id = `${LAYER_TREE_ID}-view`;
  return {
    binding: {
      componentId: id,
      componentType: 'TreeView',
      events: {
        expansionChange: [changeAction(expansion, 'treeView.expansionChange', 'expandedIds')],
        selectionChange: [changeAction(selection, 'treeView.selectionChange', 'selectedIds')],
      },
    },
    node: {
      id,
      type: 'TreeView',
      props: {
        expandedIds: [...expandedIds],
        nodes: [toTreeItem(root)],
        selectedIds: [...selectedIds],
      },
    },
  };
}

/*** Forward one TreeView event payload to the host capability beside its request context. */
function changeAction(
  { capability, input }: AnkhLayerTreeRequest,
  event: 'treeView.expansionChange' | 'treeView.selectionChange',
  field: 'expandedIds' | 'selectedIds',
) {
  return {
    target: {
      capability,
      input: { ...input, [field]: { capability: event, path: `payload.${field}` } },
    },
  };
}

/*** Project one node and all of its child branches into TreeView row data. */
function toTreeItem(node: UiNode, location?: UiNodeListLocation): TreeItemNode {
  const branch =
    location?.kind === 'slot'
      ? `Slot "${location.slot}"`
      : location?.kind === 'empty'
        ? 'Repeat empty state'
        : undefined;
  const children = listUiNodeLists(node).flatMap((list) =>
    list.nodes.map((child) => toTreeItem(child, list.location)),
  );
  return {
    id: node.id,
    label: node.alias ?? node.type,
    meta: branch === undefined ? node.id : `${branch} · ${node.id}`,
    ...(children.length === 0 ? {} : { children }),
  };
}

/*** Evaluate every layer operation against the single selected node of this screen. */
function createOperations(
  input: CreateAnkhLayerTreeInput,
  root: UiNode,
  nodeIds: readonly string[],
): readonly LayerOperation[] {
  const [nodeId, ...others] = input.selectedIds;
  if (nodeId === undefined || others.length > 0) {
    return rejectedAll('Select exactly one layer to move or remove it.');
  }
  if (!nodeIds.includes(nodeId)) {
    return rejectedAll(`Node "${nodeId}" is missing or stale in this screen.`);
  }
  return [
    createMove(input, root, nodeId, 'moveUp'),
    createMove(input, root, nodeId, 'moveDown'),
    createRemove(input, nodeId),
  ];
}

/*** State one reason for every operation when no single layer is addressed. */
function rejectedAll(reason: string): readonly LayerOperation[] {
  return (['moveUp', 'moveDown', 'remove'] as const).map((operation) =>
    rejected(operation, reason),
  );
}

/*** Offer a one-step reorder within the node's current list when the move mutation accepts it. */
function createMove(
  { manifest, move, screenId }: CreateAnkhLayerTreeInput,
  root: UiNode,
  nodeId: string,
  operation: 'moveDown' | 'moveUp',
): LayerOperation {
  if (move === undefined) return rejected(operation, 'The host has not authorized moving nodes.');
  const position = findUiNodePosition(root, nodeId);
  if (!position) return rejected(operation, 'A screen root cannot be moved.');
  const { index, location, parent } = position;
  const request: MoveManifestUiNodeInput = {
    index: index + (operation === 'moveUp' ? -1 : 1),
    nodeId,
    parentId: parent.id,
    screenId,
    ...(location.kind === 'slot' ? { slot: location.slot } : {}),
  };
  const result = moveManifestUiNode(manifest, request);
  if (result.status === 'updated')
    return offered(operation, operation === 'moveUp' ? 'Move up' : 'Move down', move, request);
  const [diagnostic] = result.diagnostics;
  if (diagnostic?.code !== 'invalid-index') {
    return rejected(operation, diagnostic?.message ?? 'The node cannot be moved.');
  }
  const edge = operation === 'moveUp' ? 'first' : 'last';
  return rejected(operation, `The node is already ${edge} in its list.`);
}

/*** Offer removal when the remove mutation accepts the selected node. */
function createRemove(
  { manifest, remove, screenId }: CreateAnkhLayerTreeInput,
  nodeId: string,
): LayerOperation {
  if (remove === undefined) {
    return rejected('remove', 'The host has not authorized removing nodes.');
  }
  const request = { nodeId, screenId };
  const result = removeManifestUiNode(manifest, request);
  return result.status === 'updated'
    ? offered('remove', 'Remove', remove, request)
    : rejected('remove', result.diagnostics.map(({ message }) => message).join(' '));
}

/*** Create the button that submits one accepted mutation input through the host capability. */
function offered(
  operation: AnkhLayerTreeOperation['operation'],
  label: string,
  { capability, input }: AnkhLayerTreeRequest,
  request: object,
): LayerOperation {
  return {
    control: createAnkhAuthoringActionControl({
      capability,
      id: `${LAYER_TREE_ID}-${operation}`,
      input: { ...input, ...toLiteralBindingInput(request) },
      label,
    }),
    state: { availability: 'available', operation },
  };
}

/*** State why one operation has no control. */
function rejected(operation: AnkhLayerTreeOperation['operation'], reason: string): LayerOperation {
  return { state: { availability: 'unavailable', operation, reason } };
}

/*** Key every composed binding by the node that owns it. */
function toBindingRegistry(
  controls: readonly { readonly binding: ComponentDataBinding }[],
): ComponentDataBindingRegistry {
  return Object.fromEntries(controls.map(({ binding }) => [binding.componentId, binding]));
}

/*** Explain why no layers can be shown, without rendering any control. */
function unavailable(reason: string): AnkhLayerTree {
  return {
    availability: 'unavailable',
    bindings: {},
    node: {
      id: `${LAYER_TREE_ID}-empty`,
      type: 'EmptyState',
      props: { description: reason, title: 'Layer tree unavailable' },
    },
    operations: [],
    reason,
  };
}
