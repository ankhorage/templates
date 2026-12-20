import { expect, test } from 'bun:test';

import type { UiNode } from '@ankhorage/contracts';

import { resolveTemplate } from '../src/index';

/*** Find one analytics node without coupling the test to the responsive layout hierarchy. */
function findNode(node: UiNode, id: string): UiNode | undefined {
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const match = findNode(child, id);
    if (match !== undefined) return match;
  }
  return undefined;
}

test('Social Media Manager composes the responsive analytics design without fabricated measurements', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { analytics } = manifest.screens;
  if (analytics === undefined) throw new Error('Missing Social Media Manager analytics screen.');

  expect(analytics.dataLoaders).toContainEqual({
    capability: 'api.social-manager.projects.social.analytics.capabilities',
    result: 'social-manager.projects.social.analytics.capabilities',
  });
  expect(findNode(analytics.root, 'analytics-provider-filter')?.props).toMatchObject({
    disabled: true,
    options: [],
  });
  expect(findNode(analytics.root, 'analytics-destination-filter')?.props).toMatchObject({
    disabled: true,
    options: [],
  });
  expect(findNode(analytics.root, 'analytics-range-filter')?.props).toMatchObject({
    disabled: true,
    options: [],
  });
  expect(findNode(analytics.root, 'analytics-reach-trend')?.props).toMatchObject({
    area: true,
    data: [],
  });
  expect(findNode(analytics.root, 'analytics-channel-summary-table')?.props).toMatchObject({
    rows: [],
  });
  expect(findNode(analytics.root, 'analytics-posts-table')?.props).toMatchObject({ rows: [] });
  expect(JSON.stringify(analytics)).not.toContain('34,820');
  expect(JSON.stringify(analytics)).not.toContain('96,540');
});
