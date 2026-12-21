import { expect, test } from 'bun:test';

import type { AppManifest, BindingInvocation, UiNode } from '@ankhorage/contracts';

import { resolveTemplate } from '../src/index';

/*** Find the Channels node with its stable authoring identity. */
function findNode(node: UiNode, id: string): UiNode | undefined {
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const match = findNode(child, id);
    if (match !== undefined) return match;
  }
  return undefined;
}

/*** Read a button's declared host operations. */
function pressTargets(manifest: AppManifest, componentId: string): readonly BindingInvocation[] {
  const binding = new Map(Object.entries(manifest.dataBindings ?? {})).get(componentId);
  return binding?.events?.press?.map(({ target }) => target) ?? [];
}

test('Social Media Manager exposes the host-owned responsive Channels workspace', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { channels } = manifest.screens;
  if (channels === undefined) throw new Error('Missing Social Media Manager channels screen.');

  expect(channels.dataLoaders).toContainEqual({
    capability: 'api.social-manager.projects.social.connections.list',
    result: 'social-manager.projects.social.connections.list',
  });
  expect(findNode(channels.root, 'channels-master-detail')).toMatchObject({
    type: 'MasterDetail',
    props: { desktopMode: 'split' },
  });
  expect(findNode(channels.root, 'channels-table')).toMatchObject({
    type: 'DataTable',
    props: { rowKey: 'connectionId' },
  });
  expect(findNode(channels.root, 'channels-supported-table')).toMatchObject({
    type: 'DataTable',
    props: { rowKey: 'providerId' },
  });
  expect(JSON.stringify(manifest.navigator)).toContain('"path":"/channels"');
  expect(pressTargets(manifest, 'channels-refresh')[0]?.capability).toBe(
    'api.social-manager.projects.social.connections.refresh',
  );
  expect(pressTargets(manifest, 'channels-reconnect')[0]?.capability).toBe(
    'api.social-manager.projects.social.connections.reconnect',
  );
  expect(
    manifest.dataBindings?.['channels-supported-table']?.events?.action?.[0]?.target.capability,
  ).toBe('api.social-manager.projects.social.connections.connect');
  expect(pressTargets(manifest, 'channels-disconnect')[0]).toMatchObject({
    capability: 'api.social-manager.projects.social.connections.disconnect',
    input: {
      connectionId: { capability: 'state.social-media-manager', path: 'channels.connectionId' },
      targetId: { capability: 'state.social-media-manager', path: 'channels.targetId' },
    },
  });
  expect(JSON.stringify(manifest)).not.toContain('clientSecret');
});
