import { describe, expect, test } from 'bun:test';

import type { AppManifest, UiNode } from '@ankhorage/contracts';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

import * as root from '../src';
import {
  createBlankScreenSpec,
  createComponentNode,
  createComponentPickerCatalog,
  createScreen,
  insertManifestUiNode,
} from '../src/authoring';

const input = { id: 'settings', name: 'Settings', rootNodeId: 'settings-root' };

/*** Build one valid manifest with a slotted node, a repeat empty state and retained bindings. */
function manifest(): AppManifest {
  const base = root.resolveTemplate('games', 'grossmeister').createAppManifest();
  const tree: UiNode = {
    id: 'home-root',
    type: 'Screen',
    children: [
      { id: 'bar', type: 'AppBar', slots: { branding: [{ id: 'slotted', type: 'Text' }] } },
      {
        id: 'list',
        type: 'View',
        repeat: {
          source: { kind: 'literal', value: [] },
          empty: [{ id: 'empty-state', type: 'Text' }],
        },
      },
    ],
  };
  return {
    ...base,
    screens: { home: { id: 'home', name: 'Home', root: tree } },
    dataBindings: {
      'retained-key': {
        componentId: 'retained-owner',
        props: { children: { value: { kind: 'literal', value: 'kept' } } },
      },
    },
  };
}

describe('component blueprint authoring', () => {
  test('publishes the operations through the root and authoring entrypoints', () => {
    expect(root.createBlankScreenSpec).toBe(createBlankScreenSpec);
    expect(root.createComponentNode).toBe(createComponentNode);
    expect(root.createComponentPickerCatalog).toBe(createComponentPickerCatalog);
    expect(root.createScreen).toBe(createScreen);
  });
});

describe('component picker catalog and node construction', () => {
  test('lists only direct manifest components with blueprints and no manifest policy', () => {
    const catalog = createComponentPickerCatalog();
    const expected = Object.values(ZORA_COMPONENT_META)
      .filter((meta) => meta.directManifestNode && meta.blueprint && !meta.manifestPolicy)
      .map(({ name }) => name);
    const labels = catalog.map(({ label }) => label);

    expect(catalog.map(({ type }) => type).sort()).toEqual(expected.sort());
    expect(expected).toContain('Screen');
    expect(expected).not.toContain('MissingElement');
    expect(labels).toEqual([...labels].sort((left, right) => left.localeCompare(right)));
  });

  test('constructs a node with the explicit identity and copied blueprint defaults', () => {
    const first = createComponentNode({ id: 'title', type: 'Text' });
    const second = createComponentNode({ id: 'subtitle', type: 'Text' });
    const defaults = ZORA_COMPONENT_META.Text?.blueprint?.defaultProps;

    expect(first).toEqual({
      ok: true,
      node: { id: 'title', type: 'Text', props: { ...defaults } },
    });
    if (!first.ok || !second.ok) throw new Error('Expected both nodes to be constructed.');
    expect(first.node.props).not.toBe(second.node.props);
    expect(first.node.props).not.toBe(defaults);
  });

  test('constructs a node that the canonical insert accepts', () => {
    const created = createComponentNode({ id: 'title', type: 'Text' });
    if (!created.ok) throw new Error(created.reason);
    const result = insertManifestUiNode(manifest(), {
      parentId: 'home-root',
      index: 0,
      node: created.node,
    });

    expect(result.status).toBe('updated');
  });

  test.each(['', '  ', ' title', '__proto__', 'constructor', 'prototype'])(
    'rejects node identity %j',
    (id) => {
      expect(createComponentNode({ id, type: 'Text' })).toEqual({
        ok: false,
        reason: 'invalid-node-id',
      });
    },
  );

  test.each(['Unknown', 'View', 'MissingElement', 'toString'])('rejects component %s', (type) => {
    expect(createComponentNode({ id: 'node', type })).toEqual({
      ok: false,
      reason: 'unsupported-component',
    });
  });
});

describe('blank screen creation', () => {
  test('constructs a blank screen with the published Screen root', () => {
    expect(createBlankScreenSpec(input)).toEqual({
      ok: true,
      screen: { id: 'settings', name: 'Settings', root: { id: 'settings-root', type: 'Screen' } },
    });
  });

  test('adds only a registry entry without mutating the source', () => {
    const source = manifest();
    const snapshot = structuredClone(source);
    const result = createScreen(source, input);

    if (!result.ok) throw new Error(result.reason);
    expect(Object.keys(result.manifest.screens)).toEqual(['home', 'settings']);
    expect(result.manifest.screens.home).toBe(source.screens.home);
    expect(result.manifest.navigator).toBe(source.navigator);
    expect(result.manifest.dataBindings).toBe(source.dataBindings);
    expect(source).toEqual(snapshot);
  });

  test.each([
    [{ id: 'home' }, 'existing-screen-id'],
    [{ rootNodeId: 'home-root' }, 'existing-node-id'],
    [{ rootNodeId: 'slotted' }, 'existing-node-id'],
    [{ rootNodeId: 'empty-state' }, 'existing-node-id'],
    [{ rootNodeId: 'retained-key' }, 'existing-node-id'],
    [{ rootNodeId: 'retained-owner' }, 'existing-node-id'],
    [{ id: ' settings' }, 'invalid-screen-id'],
    [{ id: 'prototype' }, 'invalid-screen-id'],
    [{ name: '  ' }, 'invalid-screen-name'],
    [{ rootNodeId: '' }, 'invalid-node-id'],
  ] as const)('rejects %j as %s', (override, reason) => {
    expect(createScreen(manifest(), { ...input, ...override })).toEqual({ ok: false, reason });
  });
});
