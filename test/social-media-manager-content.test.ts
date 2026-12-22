import { expect, test } from 'bun:test';

import {
  createRuntimeMemoryStateAdapter,
  resolveRuntimeBindingExpressionSync,
} from '@ankhorage/runtime';

import { resolveTemplate } from '../src/index';

/*** Resolve Content Hub rows against host-owned drafts and the reactive exact-title search state. */
function resolveContentDraftRows(search: string) {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const rows = manifest.dataBindings?.['content-draft-table']?.props?.rows?.value;
  if (rows === undefined) throw new Error('Content Hub must bind draft rows.');
  return resolveRuntimeBindingExpressionSync(rows, {
    resultSlots: {
      'social-manager.projects.social.drafts.list': [
        {
          content: { title: 'Product tip' },
          id: 'draft-product-tip',
          revision: 1,
          updatedAt: '2026-12-22T12:00:00.000Z',
        },
        {
          content: { title: 'Industry insight' },
          id: 'draft-industry-insight',
          revision: 2,
          updatedAt: '2026-12-22T13:00:00.000Z',
        },
      ],
    },
    stateAdapter: createRuntimeMemoryStateAdapter({
      initialState: { 'social-media-manager': { content: { search } } },
    }),
  });
}

test('Social Media Manager filters Content Hub rows by the available exact draft title only', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { content } = manifest.screens;
  if (content === undefined) throw new Error('Missing Social Media Manager content screen.');

  const statusTabs = content.root.children?.find(({ id }) => id === 'content-master-detail');
  expect(JSON.stringify(statusTabs)).toContain('"items":[{"value":"drafts","label":"Drafts"}]');
  expect(manifest.dataBindings?.['content-status-tabs']).toBeUndefined();
  expect(resolveContentDraftRows('')).toHaveLength(2);
  expect(resolveContentDraftRows('Product tip')).toEqual([
    {
      id: 'draft-product-tip',
      revision: 1,
      title: 'Product tip',
      updatedAt: '2026-12-22T12:00:00.000Z',
    },
  ]);
  expect(resolveContentDraftRows('Scheduled')).toEqual([]);
});
