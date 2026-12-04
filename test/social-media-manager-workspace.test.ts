import type { UiNode } from '@ankhorage/contracts';
import { expect, test } from 'bun:test';

import { resolveTemplate } from '../src/index';

/*** Find one manifest node by its stable authoring identity. */
function findNode(node: UiNode, id: string): UiNode | undefined {
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const match = findNode(child, id);
    if (match !== undefined) return match;
  }
  return undefined;
}

test('Social Media Manager reconstructs the approved workspace around the retained Calendar owner node', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { calendar } = manifest.screens;
  if (calendar === undefined) throw new Error('Missing Social Media Manager calendar screen.');

  const workspace = findNode(calendar.root, 'calendar-dashboard');
  const composer = findNode(calendar.root, 'calendar-dashboard-composer');

  expect(workspace).toMatchObject({
    type: 'Grid',
    props: {
      cols: { base: 1, sm: 1, md: 2, lg: 3, xl: 3 },
      minItemWidth: { base: 280, sm: 280, md: 300, lg: 300, xl: 300 },
    },
  });
  expect(findNode(calendar.root, 'calendar-schedule')?.type).toBe('Calendar');
  expect(findNode(composer ?? { id: '', type: '' }, 'composer-title-input')?.type).toBe(
    'TextInput',
  );
  expect(findNode(composer ?? { id: '', type: '' }, 'composer-save-draft')?.type).toBe('Button');
  expect(findNode(calendar.root, 'calendar-connected-channels')?.repeat?.source).toMatchObject({
    capability: 'api.social-manager.projects.social.connections.list',
  });
  expect(findNode(calendar.root, 'calendar-media-grid')?.repeat?.source).toMatchObject({
    capability: 'api.social-manager.projects.social.media.list',
  });
  expect(findNode(calendar.root, 'calendar-media-id')?.type).toBe('Text');
  expect(findNode(calendar.root, 'calendar-media-thumbnail')).toBeUndefined();
  expect(findNode(calendar.root, 'calendar-media-uploader')).toMatchObject({
    type: 'Uploader',
    props: { type: 'image', accept: 'image/*' },
  });
  expect(calendar.dataLoaders).toContainEqual({
    capability: 'api.social-manager.projects.social.connections.list',
    result: 'social-manager.projects.social.connections.list',
  });
  expect(calendar.dataLoaders).toContainEqual({
    capability: 'api.social-manager.projects.social.media.list',
    result: 'social-manager.projects.social.media.list',
  });
  expect(JSON.stringify(manifest.navigator)).toContain('calendar-month');
});
