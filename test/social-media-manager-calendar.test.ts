import { expect, test } from 'bun:test';

import type { UiNode } from '@ankhorage/contracts';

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

test('Social Media Manager Calendar keeps publications at any hour visible', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const root = manifest.screens.calendar?.root;
  if (root === undefined) throw new Error('Missing Social Media Manager calendar screen.');
  const calendar = findNode(root, 'calendar-schedule');

  expect(calendar?.props).toMatchObject({
    view: 'week',
    timeZone: 'Europe/Zurich',
    weekLayout: 'fit',
  });
  expect(calendar?.props).not.toHaveProperty('visibleTimeRange');
  expect(manifest.dataBindings?.['calendar-schedule']?.props?.events).toMatchObject({
    value: {
      kind: 'fallback',
      value: {
        kind: 'project',
        source: {
          capability: 'api.social-manager.projects.social.publications.calendar.list',
          result: 'social-manager.projects.social.publications.calendar.list',
        },
      },
    },
  });
});
