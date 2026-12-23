import { expect, test } from 'bun:test';

import type { UiNode } from '@ankhorage/contracts';
import {
  createRuntimeMemoryStateAdapter,
  resolveRuntimeBindingExpressionSync,
} from '@ankhorage/runtime';

import { resolveTemplate } from '../src/index';

/*** Find one authored node by its stable manifest identity. */
function findNode(node: UiNode, id: string): UiNode | undefined {
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const match = findNode(child, id);
    if (match !== undefined) return match;
  }
  return undefined;
}

/*** Resolve Content Hub rows against the authoritative projection and reactive exact-title search. */
function resolveContentRows(search: string, status = 'all') {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const rows = manifest.dataBindings?.['content-draft-table']?.props?.rows?.value;
  if (rows === undefined) throw new Error('Content Hub must bind draft rows.');
  return resolveRuntimeBindingExpressionSync(rows, {
    resultSlots: {
      'social-manager.projects.social.content.list': [
        {
          draftId: 'draft-product-tip',
          id: 'draft:draft-product-tip',
          kind: 'draft',
          media: { url: 'https://media.example.test/product-tip' },
          mediaIds: ['media-product-tip'],
          revision: 1,
          title: 'Product tip',
          updatedAt: '2026-12-22T12:00:00.000Z',
        },
        {
          channel: 'LinkedIn',
          draftId: 'draft-industry-insight',
          id: 'publication:run-industry-insight',
          kind: 'publication',
          media: { url: 'https://media.example.test/industry-insight' },
          mediaIds: ['media-industry-insight'],
          plannedAt: '2026-12-23T13:00:00.000Z',
          revision: 2,
          status: 'pending',
          title: 'Industry insight',
        },
      ],
    },
    stateAdapter: createRuntimeMemoryStateAdapter({
      initialState: { 'social-media-manager': { content: { search, status } } },
    }),
  });
}

test('Social Media Manager projects authoritative Content Hub rows with actual status filters', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { content } = manifest.screens;
  if (content === undefined) throw new Error('Missing Social Media Manager content screen.');

  const statusTabs = content.root.children?.[1]?.children?.find(
    ({ id }) => id === 'content-master-detail',
  );
  expect(JSON.stringify(statusTabs)).toContain('"value":"all","label":"All"');
  expect(JSON.stringify(statusTabs)).toContain('"value":"scheduled","label":"Scheduled"');
  expect(
    manifest.dataBindings?.['content-status-tabs']?.events?.valueChange?.[0]?.target,
  ).toMatchObject({
    capability: 'state.set',
  });
  expect(resolveContentRows('')).toHaveLength(2);
  expect(JSON.stringify(resolveContentRows('Product tip'))).toBe(
    '[{"draftId":"draft-product-tip","id":"draft:draft-product-tip","kind":"draft","mediaIds":["media-product-tip"],"revision":1,"status":"draft","thumbnail":"https://media.example.test/product-tip","title":"Product tip"}]',
  );
  expect(resolveContentRows('', 'drafts')).toHaveLength(1);
  expect(JSON.stringify(resolveContentRows('', 'scheduled'))).toBe(
    '[{"channel":"LinkedIn","draftId":"draft-industry-insight","id":"publication:run-industry-insight","kind":"publication","mediaIds":["media-industry-insight"],"plannedAt":"2026-12-23T13:00:00.000Z","revision":2,"status":"pending","thumbnail":"https://media.example.test/industry-insight","title":"Industry insight"}]',
  );
  expect(resolveContentRows('', 'published')).toEqual([]);
});

test('Social Media Manager keeps table identity separate from selected draft identity', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const activation = manifest.dataBindings?.['content-draft-table']?.events?.rowActivate;

  expect(manifest.dataBindings?.['content-draft-table']?.props?.activeRowId?.value).toMatchObject({
    value: { capability: 'state.social-media-manager', path: 'content.selectedRowId' },
  });
  expect(activation?.[0]?.target.input).toMatchObject({
    path: { kind: 'literal', value: 'social-media-manager.content.pendingRow' },
    value: {
      kind: 'filter',
      rules: [
        { path: 'id', value: { capability: 'dataTable.rowActivate', path: 'payload.rowId' } },
      ],
    },
  });
  expect(JSON.stringify(manifest.dataBindings?.['composer-save-draft'])).toContain(
    'projects.social.drafts.update',
  );
  expect(JSON.stringify(manifest.dataBindings?.['composer-save-draft'])).toContain(
    'projects.social.drafts.create',
  );
  expect(JSON.stringify(manifest.dataBindings?.['content-new-post'])).toContain(
    'content.selectedRow',
  );
});

test('Social Media Manager derives a publication selection from the activated pending row', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const activation = manifest.dataBindings?.['content-draft-table']?.events?.rowActivate;

  expect(
    activation?.find(
      ({ target }) =>
        target.capability === 'state.set' &&
        JSON.stringify(target.input).includes('social-media-manager.content.editorMode') &&
        JSON.stringify(target.input).includes('publication'),
    ),
  ).toMatchObject({
    when: {
      operator: 'eq',
      source: { capability: 'state.social-media-manager', path: 'content.pendingRow.0.kind' },
      value: { kind: 'literal', value: 'publication' },
    },
  });
});

test('Social Media Manager derives a draft selection after publication from the activated pending row', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const activation = manifest.dataBindings?.['content-draft-table']?.events?.rowActivate;

  expect(
    activation?.find(
      ({ target }) => target.capability === 'api.social-manager.projects.social.drafts.read',
    ),
  ).toMatchObject({
    when: {
      operator: 'eq',
      source: { capability: 'state.social-media-manager', path: 'content.pendingRow.0.kind' },
      value: { kind: 'literal', value: 'draft' },
    },
  });
});

test('Social Media Manager saves created drafts as editable drafts and keeps publications read-only', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const saveDraft = manifest.dataBindings?.['composer-save-draft']?.events?.press;

  expect(
    saveDraft?.find(
      ({ target }) => target.capability === 'api.social-manager.projects.social.drafts.create',
    ),
  ).toMatchObject({
    when: {
      operator: 'eq',
      value: { kind: 'literal', value: 'new' },
    },
  });
  expect(
    saveDraft?.find(
      ({ target }) =>
        target.capability === 'state.set' &&
        JSON.stringify(target.input).includes('social-media-manager.content.editorMode'),
    ),
  ).toMatchObject({
    target: {
      capability: 'state.set',
      input: {
        path: { kind: 'literal', value: 'social-media-manager.content.editorMode' },
        value: { kind: 'literal', value: 'draft' },
      },
    },
    when: {
      operator: 'neq',
      value: { kind: 'literal', value: 0 },
      source: {
        kind: 'transform',
        transforms: ['length'],
        value: {
          kind: 'filter',
          rules: [{ path: 'guard', value: { kind: 'literal', value: 'new' } }],
          existence: [{ operator: 'exists', path: 'id' }],
        },
      },
    },
  });
});

test('Social Media Manager keeps publication details read-only', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const publicationDetails = manifest.dataBindings?.['content-publication-details'];
  const composerPane = manifest.dataBindings?.['content-composer-pane'];
  const publicationNode = JSON.stringify(
    findNode(manifest.screens.content?.root ?? { id: '', type: '' }, 'content-publication-details'),
  );

  expect(composerPane?.props?.when?.value).toMatchObject({
    kind: 'lookup',
    cases: [
      { key: 'draft', value: { kind: 'literal', value: true } },
      { key: 'new', value: { kind: 'literal', value: true } },
    ],
  });
  expect(publicationDetails?.props?.when?.value).toMatchObject({
    kind: 'lookup',
    cases: [{ key: 'publication', value: { kind: 'literal', value: true } }],
  });
  expect(publicationNode).not.toContain('composer-save-draft');
  expect(publicationNode).not.toContain('composer-publish-now');
  expect(publicationNode).toContain('content-publication-status-value');
});

test('Social Media Manager carries selected media into an explicit composer session from both library layouts', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const desktopUseInPost = manifest.dataBindings?.['library-use-in-post']?.events?.press;
  const compactUseInPost = manifest.dataBindings?.['library-compact-use-in-post']?.events?.press;

  expect(desktopUseInPost).toEqual(compactUseInPost);
  expect(desktopUseInPost).toContainEqual({
    target: {
      capability: 'state.set',
      input: {
        path: { kind: 'literal', value: 'social-media-manager.draft.mediaId' },
        value: { capability: 'state.social-media-manager', path: 'library.selectedMediaId' },
      },
    },
  });
  expect(desktopUseInPost).toContainEqual({
    target: {
      capability: 'state.set',
      input: {
        path: { kind: 'literal', value: 'social-media-manager.content.selected-media' },
        value: { capability: 'state.social-media-manager', path: 'library.previewUrl' },
      },
    },
  });
  expect(desktopUseInPost).toContainEqual({
    target: {
      capability: 'state.set',
      input: {
        path: { kind: 'literal', value: 'social-media-manager.content.editorMode' },
        value: { kind: 'literal', value: 'new' },
      },
    },
    when: {
      operator: 'eq',
      source: {
        kind: 'fallback',
        value: { capability: 'state.social-media-manager', path: 'content.editorMode' },
        fallback: { kind: 'literal', value: 'new' },
      },
      value: { kind: 'literal', value: 'publication' },
    },
  });
});
