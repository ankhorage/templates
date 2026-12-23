import { describe, expect, test } from 'bun:test';

import type { AppManifest, UiNode } from '@ankhorage/contracts';

import { resolveTemplate } from '../src';
import {
  insertManifestUiNode,
  moveManifestUiNode,
  removeManifestUiNode,
  resolveManifestUiNode,
  updateManifestUiNodeProperty,
} from '../src/authoring';

const text = (id: string): UiNode => ({ id, type: 'Text', props: { children: id } });
const binding = (componentId: string) => ({
  componentId,
  props: { children: { value: { kind: 'literal' as const, value: componentId } } },
});

/*** Build one valid manifest with children, a slot, a repeat scope and bindings. */
function manifest(): AppManifest {
  const base = resolveTemplate('games', 'grossmeister').createAppManifest();
  const root: UiNode = {
    id: 'root',
    type: 'Screen',
    children: [
      {
        id: 'bar',
        type: 'AppBar',
        slots: { branding: [text('brand')] },
      },
      { id: 'box', type: 'View', children: [text('a'), text('b'), text('c')] },
      {
        id: 'list',
        type: 'View',
        repeat: { source: { kind: 'literal', value: [] }, empty: [text('none')] },
        children: [text('item')],
      },
    ],
  };
  return {
    ...base,
    screens: { ...base.screens, tree: { id: 'tree', name: 'Tree', root } },
    navigator: base.navigator,
    dataBindings: { a: binding('a'), brand: binding('brand'), b: binding('b') },
  };
}

/*** Read the child identities of one node after a successful mutation. */
function childIds(value: AppManifest, nodeId: string): readonly string[] | undefined {
  const result = resolveManifestUiNode(value, nodeId, 'tree');
  return result.status === 'resolved' ? result.resolved.node.children?.map((c) => c.id) : undefined;
}

/*** Unwrap a successful mutation. */
function updated(result: ReturnType<typeof removeManifestUiNode>): AppManifest {
  if (result.status !== 'updated') throw new Error(result.diagnostics[0]?.message);
  return result.manifest;
}

describe('insertManifestUiNode', () => {
  test('inserts at an explicit position without changing the input', () => {
    const input = manifest();
    const snapshot = structuredClone(input);
    const result = updated(
      insertManifestUiNode(input, { parentId: 'box', node: text('new'), index: 1 }),
    );
    expect(childIds(result, 'box')).toEqual(['a', 'new', 'b', 'c']);
    expect(input).toEqual(snapshot);
  });

  test('inserts into a declared slot', () => {
    const result = updated(
      insertManifestUiNode(manifest(), {
        parentId: 'bar',
        slot: 'search',
        node: { id: 'search', type: 'SearchInput' },
        index: 0,
      }),
    );
    expect(resolveManifestUiNode(result, 'search').status).toBe('resolved');
  });

  test.each([
    ['duplicate-node-id', { parentId: 'box', node: text('brand'), index: 0 }],
    [
      'duplicate-node-id',
      { parentId: 'box', node: { id: 'n', type: 'View', children: [text('n')] }, index: 0 },
    ],
    ['unsupported-placement', { parentId: 'a', node: text('n'), index: 0 }],
    ['unsupported-placement', { parentId: 'bar', slot: 'nope', node: text('n'), index: 0 }],
    ['unsupported-placement', { parentId: 'bar', slot: 'search', node: text('n'), index: 0 }],
    [
      'unsupported-placement',
      {
        parentId: 'box',
        node: { id: 'n', type: 'View', children: [{ id: 'm', type: 'Tab' }] },
        index: 0,
      },
    ],
    ['unknown-component', { parentId: 'box', node: { id: 'n', type: 'Nope' }, index: 0 }],
    ['invalid-index', { parentId: 'box', node: text('n'), index: 4 }],
    ['invalid-manifest', { parentId: 'box', node: { id: 'n' } as UiNode, index: 0 }],
    ['missing-node', { parentId: 'gone', node: text('n'), index: 0 }],
  ])('rejects %s', (code, input) => {
    expect(insertManifestUiNode(manifest(), input)).toMatchObject({
      status: 'rejected',
      diagnostics: [{ code }],
    });
  });
});

describe('moveManifestUiNode', () => {
  test('reorders siblings using the index after detaching', () => {
    const result = updated(
      moveManifestUiNode(manifest(), { nodeId: 'a', parentId: 'box', index: 2 }),
    );
    expect(childIds(result, 'box')).toEqual(['b', 'c', 'a']);
  });

  test('reparents while keeping identity and bindings', () => {
    const input = manifest();
    const result = updated(moveManifestUiNode(input, { nodeId: 'b', parentId: 'root', index: 0 }));
    expect(childIds(result, 'root')).toEqual(['b', 'bar', 'box', 'list']);
    expect(childIds(result, 'box')).toEqual(['a', 'c']);
    expect(result.dataBindings).toEqual(input.dataBindings);
  });

  test.each([
    ['unsupported-placement', { nodeId: 'root', parentId: 'box', index: 0 }],
    ['unsupported-placement', { nodeId: 'box', parentId: 'box', index: 0 }],
    ['unsupported-placement', { nodeId: 'item', parentId: 'box', index: 0 }],
    ['unsupported-placement', { nodeId: 'a', parentId: 'list', index: 0 }],
    ['unsupported-placement', { nodeId: 'none', parentId: 'list', index: 0 }],
    ['unsupported-placement', { nodeId: 'a', parentId: 'bar', slot: 'search', index: 0 }],
    ['invalid-index', { nodeId: 'a', parentId: 'box', index: 3 }],
  ])('rejects %s for %o', (code, input) => {
    expect(moveManifestUiNode(manifest(), input)).toMatchObject({
      status: 'rejected',
      diagnostics: [{ code }],
    });
  });
});

describe('removeManifestUiNode', () => {
  test('removes a subtree and only the bindings it owned', () => {
    const result = updated(removeManifestUiNode(manifest(), { nodeId: 'bar' }));
    expect(childIds(result, 'root')).toEqual(['box', 'list']);
    expect(Object.keys(result.dataBindings ?? {})).toEqual(['a', 'b']);
  });

  test('retains a binding whose identity is still used by another screen', () => {
    const input = manifest();
    const other = { id: 'other', name: 'Other', root: text('a') };
    const result = updated(
      removeManifestUiNode(
        { ...input, screens: { ...input.screens, other } },
        { nodeId: 'a', screenId: 'tree' },
      ),
    );
    expect(result.dataBindings?.a).toEqual(binding('a'));
  });

  test('removes repeat empty-state nodes and rejects screen roots', () => {
    const result = updated(removeManifestUiNode(manifest(), { nodeId: 'none' }));
    expect(resolveManifestUiNode(result, 'none').status).toBe('rejected');
    expect(removeManifestUiNode(manifest(), { nodeId: 'root' })).toMatchObject({
      status: 'rejected',
      diagnostics: [{ code: 'unsupported-placement' }],
    });
  });
});

const view = (id: string, children: UiNode[]): UiNode => ({ id, type: 'View', children });

/*** Build a manifest whose two same-named parents each own one uniquely named child. */
function twins(root: UiNode): AppManifest {
  const base = manifest();
  return {
    ...base,
    screens: { ...base.screens, tree: { id: 'tree', name: 'Tree', root } },
  };
}

const siblings: UiNode = {
  id: 'root',
  type: 'Screen',
  children: [view('box', [text('a')]), view('box', [text('b')]), view('target', [])],
};
const nested: UiNode = view('root', [view('box', [view('box', [text('a')]), text('b')])]);
const slotted: UiNode = view('root', [
  { id: 'bar', type: 'AppBar', slots: { branding: [text('b')] } },
  { id: 'bar', type: 'AppBar', slots: { branding: [text('a')] } },
]);

const repeated = (id: string, children: UiNode[]): UiNode => ({
  ...view(id, children),
  repeat: { source: { kind: 'literal', value: [] } },
});

describe('repeated parent identities', () => {
  test.each([
    ['sibling', siblings, [view('box', []), view('box', [text('b')]), view('target', [])]],
    ['nested', nested, [view('box', [view('box', []), text('b')])]],
    [
      'slot',
      slotted,
      [
        { id: 'bar', type: 'AppBar', slots: { branding: [text('b')] } },
        { id: 'bar', type: 'AppBar', slots: { branding: [] } },
      ],
    ],
  ])('removes only from the exact %s parent', (_, root, children) => {
    const input = twins(root);
    const result = updated(removeManifestUiNode(input, { nodeId: 'a', screenId: 'tree' }));
    expect(result.screens.tree?.root.children).toEqual(children);
    expect(Object.keys(result.dataBindings ?? {})).toEqual(['brand', 'b']);
    expect(input.screens.tree?.root).toEqual(root);
  });

  test('moves only from the exact source parent', () => {
    const input = twins(siblings);
    const result = updated(
      moveManifestUiNode(input, { nodeId: 'b', parentId: 'target', index: 0, screenId: 'tree' }),
    );
    expect(result.screens.tree?.root.children).toEqual([
      view('box', [text('a')]),
      view('box', []),
      view('target', [text('b')]),
    ]);
    expect(result.dataBindings).toEqual(input.dataBindings);
  });

  test('rejects an ambiguous destination parent', () => {
    expect(
      moveManifestUiNode(twins(siblings), {
        nodeId: 'a',
        parentId: 'box',
        index: 0,
        screenId: 'tree',
      }),
    ).toMatchObject({ status: 'rejected', diagnostics: [{ code: 'ambiguous-node' }] });
  });
});

describe('repeat scopes with shared identities', () => {
  test.each([
    [
      'two repeat owners sharing an identity',
      [repeated('list', [view('from', [text('a')])]), repeated('list', [view('to', [])])],
    ],
    [
      'identities that only match once joined',
      [
        repeated('x\u0000y', [view('from', [text('a')])]),
        repeated('x', [repeated('y', [view('to', [])])]),
      ],
    ],
  ])('rejects a move across %s', (_, children) => {
    const input = twins(view('root', children));
    expect(
      moveManifestUiNode(input, { nodeId: 'a', parentId: 'to', index: 0, screenId: 'tree' }),
    ).toMatchObject({ status: 'rejected', diagnostics: [{ code: 'unsupported-placement' }] });
  });

  test('moves within one repeat scope whose identity is shared', () => {
    const input = twins(
      view('root', [
        repeated('list', [view('from', [text('a')]), view('to', [])]),
        repeated('list', [text('b')]),
      ]),
    );
    const result = updated(
      moveManifestUiNode(input, { nodeId: 'a', parentId: 'to', index: 0, screenId: 'tree' }),
    );
    expect(result.screens.tree?.root.children).toEqual([
      repeated('list', [view('from', []), view('to', [text('a')])]),
      repeated('list', [text('b')]),
    ]);
  });
});

test('property updates reach nodes inside named slots', () => {
  const result = updateManifestUiNodeProperty(
    { ...manifest(), dataBindings: {} },
    { nodeId: 'brand', property: 'text', value: 'Changed' },
  );
  expect(result).toMatchObject({
    status: 'updated',
    resolved: { node: { props: { text: 'Changed' } } },
  });
});
