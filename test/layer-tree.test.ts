import { describe, expect, test } from 'bun:test';

import type { AppManifest, BindingInputMap, UiNode } from '@ankhorage/contracts';

import {
  type AnkhLayerTree,
  createAnkhLayerTree,
  type CreateAnkhLayerTreeInput,
  moveManifestUiNode,
  removeManifestUiNode,
  resolveTemplate,
} from '../src/index.js';

import { isBindingInvocation } from './fixtures/isBindingInvocation.js';

const ROOT: UiNode = {
  id: 'root',
  type: 'Screen',
  children: [
    {
      id: 'bar',
      type: 'AppBar',
      slots: { actions: [{ id: 'action', type: 'Button' }] },
    },
    { alias: 'Headline', id: 'title', type: 'Text' },
    {
      id: 'list',
      type: 'View',
      repeat: { source: { kind: 'literal', value: [] }, empty: [{ id: 'none', type: 'Text' }] },
      children: [{ id: 'row', type: 'Text' }],
    },
  ],
};

const MANIFEST: AppManifest = {
  ...resolveTemplate('games', 'grossmeister').createAppManifest(),
  dataBindings: {},
  screens: { home: { id: 'home', name: 'Home', root: ROOT } },
};

const INPUT: CreateAnkhLayerTreeInput = {
  expandedIds: ['root', 'bar'],
  expansion: { capability: 'studio.layers.expand' },
  manifest: MANIFEST,
  move: {
    capability: 'templates.manifest.node.move',
    input: { revisionId: { kind: 'literal', value: 'r1' } },
  },
  remove: { capability: 'templates.manifest.node.remove' },
  screenId: 'home',
  selectedIds: ['title'],
  selection: {
    capability: 'studio.layers.select',
    input: { screenId: { kind: 'literal', value: 'home' } },
  },
};

interface TreeItem {
  readonly id: string;
  readonly label: string;
  readonly meta: string;
  readonly children?: readonly TreeItem[];
}

function treeNode(tree: AnkhLayerTree): UiNode | undefined {
  return tree.node.children?.find(({ type }) => type === 'TreeView');
}

function outline(items: readonly TreeItem[]): unknown[] {
  return items.map(({ children, id }) => (children ? [id, outline(children)] : id));
}

function items(tree: AnkhLayerTree): readonly TreeItem[] {
  return treeNode(tree)?.props?.nodes as readonly TreeItem[];
}

function submitted(tree: AnkhLayerTree, operation: string): Record<string, unknown> | undefined {
  const target = tree.bindings[`ankh-layer-tree-${operation}`]?.events?.press?.[0]?.target;
  const input: BindingInputMap | undefined =
    target !== undefined && isBindingInvocation(target) ? target.input : undefined;
  return (
    input &&
    Object.fromEntries(
      Object.entries(input).map(([key, expression]) => [
        key,
        'kind' in expression && expression.kind === 'literal' ? expression.value : undefined,
      ]),
    )
  );
}

function reasons(tree: AnkhLayerTree): Record<string, string | undefined> {
  return Object.fromEntries(
    tree.operations.map((state) => [
      state.operation,
      state.availability === 'available' ? undefined : state.reason,
    ]),
  );
}

describe('layer tree projection', () => {
  test('projects children, slots and repeat empty nodes under their identities', () => {
    const tree = createAnkhLayerTree(INPUT);
    expect(outline(items(tree))).toEqual([
      ['root', [['bar', ['action']], 'title', ['list', ['row', 'none']]]],
    ]);
    const [root] = items(tree);
    expect(root?.children?.[0]?.children?.[0]?.meta).toBe('Slot "actions" · action');
    expect(root?.children?.[1]?.label).toBe('Headline');
    expect(root?.children?.[2]?.children?.[1]?.meta).toBe('Repeat empty state · none');
  });

  test('controls TreeView with host state and forwards its events to host capabilities', () => {
    const tree = createAnkhLayerTree(INPUT);
    expect(treeNode(tree)?.props).toMatchObject({
      expandedIds: ['root', 'bar'],
      selectedIds: ['title'],
    });
    const events = tree.bindings['ankh-layer-tree-view']?.events;
    expect(events?.selectionChange?.[0]?.target).toEqual({
      capability: 'studio.layers.select',
      input: {
        screenId: { kind: 'literal', value: 'home' },
        selectedIds: { capability: 'treeView.selectionChange', path: 'payload.selectedIds' },
      },
    });
    expect(events?.expansionChange?.[0]?.target).toEqual({
      capability: 'studio.layers.expand',
      input: {
        expandedIds: { capability: 'treeView.expansionChange', path: 'payload.expandedIds' },
      },
    });
  });
});

describe('layer tree operations', () => {
  test('submits move and remove inputs the published mutations accept', () => {
    const tree = createAnkhLayerTree(INPUT);
    const up = submitted(tree, 'moveUp');
    expect(up).toEqual({
      index: 0,
      nodeId: 'title',
      parentId: 'root',
      revisionId: 'r1',
      screenId: 'home',
    });
    expect(submitted(tree, 'moveDown')).toMatchObject({ index: 2 });
    expect(submitted(tree, 'remove')).toEqual({ nodeId: 'title', screenId: 'home' });
    const { revisionId: _context, ...move } = up ?? {};
    expect(moveManifestUiNode(MANIFEST, move as never).status).toBe('updated');
    expect(removeManifestUiNode(MANIFEST, submitted(tree, 'remove') as never).status).toBe(
      'updated',
    );
  });

  test('keeps a slot node in its slot and states both list edges', () => {
    const tree = createAnkhLayerTree({ ...INPUT, selectedIds: ['action'] });
    expect(reasons(tree)).toEqual({
      moveDown: 'The node is already last in its list.',
      moveUp: 'The node is already first in its list.',
      remove: undefined,
    });
  });

  test.each([
    ['the screen root', ['root'], 'A screen root cannot be moved.'],
    ['a repeat empty node', ['none'], 'Repeat empty-state nodes cannot be moved.'],
    ['no selection', [], 'Select exactly one layer to move or remove it.'],
    ['several layers', ['title', 'bar'], 'Select exactly one layer to move or remove it.'],
    ['a stale identity', ['gone'], 'Node "gone" is missing or stale in this screen.'],
  ])('states why %s cannot be moved', (_name, selectedIds, reason) => {
    const tree = createAnkhLayerTree({ ...INPUT, selectedIds });
    expect(reasons(tree).moveUp).toBe(reason);
    expect(submitted(tree, 'moveUp')).toBeUndefined();
  });
});

describe('layer tree availability', () => {
  test('offers no control without host authority', () => {
    const { move: _move, remove: _remove, ...unauthorized } = INPUT;
    const tree = createAnkhLayerTree(unauthorized);
    expect(tree.availability).toBe('available');
    expect(tree.operations.map(({ availability }) => availability)).toEqual([
      'unavailable',
      'unavailable',
      'unavailable',
    ]);
    expect(Object.keys(tree.bindings)).toEqual(['ankh-layer-tree-view']);
    expect(tree.node.children?.map(({ type }) => type)).toEqual(['TreeView']);
  });

  test.each([
    ['a missing screen', { ...INPUT, screenId: 'gone' }],
    [
      'a repeated identity',
      {
        ...INPUT,
        manifest: {
          ...MANIFEST,
          screens: {
            home: {
              id: 'home',
              name: 'Home',
              root: { ...ROOT, children: [{ id: 'root', type: 'Text' }] },
            },
          },
        },
      },
    ],
  ])('is unavailable for %s', (_name, input) => {
    const tree = createAnkhLayerTree(input);
    expect(tree.availability).toBe('unavailable');
    expect(tree.bindings).toEqual({});
    expect(tree.node.type).toBe('EmptyState');
  });
});
