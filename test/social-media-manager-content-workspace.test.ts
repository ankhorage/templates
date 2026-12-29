import { expect, test } from 'bun:test';

import type { UiNode } from '@ankhorage/contracts';

import { resolveTemplate } from '../src/index';

/*** Find a Content Hub node by its stable manifest identity. */
function findNode(node: UiNode, id: string): UiNode | undefined {
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const match = findNode(child, id);
    if (match !== undefined) return match;
  }
  return undefined;
}

test('Social Media Manager composes the Content Hub from the authoritative owner projection', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { content } = manifest.screens;
  if (content === undefined) throw new Error('Missing Social Media Manager content screen.');

  expect(content.dataLoaders).toContainEqual({
    capability: 'api.social-manager.projects.social.content.list',
    result: 'social-manager.projects.social.content.list',
    enrich: {
      path: '',
      item: {
        capability: 'api.social-manager.projects.social.media.content',
        input: { mediaId: { capability: 'runtime.repeat.item', path: 'mediaIds.0' } },
        result: 'media',
      },
    },
  });
  expect(findNode(content.root, 'content-master-detail')).toMatchObject({ type: 'View' });
  expect(findNode(content.root, 'content-overview-pane')).toMatchObject({ type: 'View' });
  expect(findNode(content.root, 'content-editor-pane')).toMatchObject({ type: 'View' });
  expect(findNode(content.root, 'content-library-card')).toMatchObject({
    type: 'Card',
    props: { tone: 'subtle' },
  });
  expect(findNode(content.root, 'content-draft-table')).toMatchObject({
    type: 'DataTable',
    props: { rowKey: 'id' },
  });
  const table = JSON.stringify(findNode(content.root, 'content-draft-table'));
  expect(table).toContain('"kind":"image"');
  expect(table).toContain('"header":"Channel"');
  expect(table).toContain('"header":"Planned date & time"');
  expect(findNode(content.root, 'content-back-to-list-wide')).toMatchObject({ type: 'View' });
  expect(findNode(content.root, 'composer-preview')?.type).toBe('PostCard');
  const bindings = JSON.stringify(manifest.dataBindings?.['content-draft-table']);
  expect(bindings).toContain('projects.social.drafts.read');
  expect(bindings).toContain('draft.revision');
  expect(bindings).toContain('content.activePane');
});

test('Social Media Manager uses the compiled indigo workspace theme and an edge-to-edge onboarding shell', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { onboarding } = manifest.screens;
  if (onboarding === undefined) throw new Error('Missing Social Media Manager onboarding screen.');

  expect(manifest.themes['studio-social']).toMatchObject({
    light: { harmony: 'analogous', primaryColor: '#6D28D9' },
    recipes: {
      components: {
        Button: { color: 'primary', size: 'm', variant: 'solid' },
        Card: { compact: true, radius: 'l' },
      },
    },
    tokens: { typography: { headings: { '1': { lineHeight: 40, size: 32 } } } },
  });
  expect(findNode(onboarding.root, 'onboarding-workspace-header')).toMatchObject({
    type: 'AppBar',
  });
});

test('Social Media Manager uses released reference-specific workspace surfaces', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();

  expect(
    findNode(manifest.screens.analytics?.root ?? { id: '', type: '' }, 'analytics-workspace')
      ?.props,
  ).toMatchObject({ p: 'm' });
  expect(
    findNode(manifest.screens.library?.root ?? { id: '', type: '' }, 'library-workspace')?.props,
  ).toMatchObject({ p: 'm' });
  expect(
    findNode(manifest.screens.approvals?.root ?? { id: '', type: '' }, 'approvals-master-detail')
      ?.props,
  ).toMatchObject({ masterWidth: 60 });
});
