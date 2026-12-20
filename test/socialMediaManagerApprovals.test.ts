import { expect, test } from 'bun:test';

import type { AppManifest, UiNode } from '@ankhorage/contracts';

import { resolveTemplate } from '../src/index';

/*** Find one manifest node by stable authoring identity. */
function findNode(node: UiNode, id: string): UiNode | undefined {
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const match = findNode(child, id);
    if (match !== undefined) return match;
  }
  return undefined;
}

/*** Read the ordered published host operations bound to a press event. */
function pressTargets(manifest: AppManifest, componentId: string) {
  return (
    Object.entries(manifest.dataBindings ?? {})
      .find(([id]) => id === componentId)?.[1]
      .events?.press?.map(({ target }) => target) ?? []
  );
}

test('Social Media Manager binds the approval inbox to the exact selected host publication run', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { approvals } = manifest.screens;
  if (approvals === undefined) throw new Error('Missing Social Media Manager approvals screen.');

  expect(findNode(approvals.root, 'approvals-master-detail')?.type).toBe('MasterDetail');
  expect(findNode(approvals.root, 'approvals-table')).toMatchObject({
    type: 'DataTable',
    props: { rowKey: 'id' },
  });
  expect(findNode(approvals.root, 'approvals-post-card')?.type).toBe('PostCard');
  const selectApproval = manifest.dataBindings?.['approvals-table']?.events?.rowActivate;
  expect(selectApproval?.[0]).toMatchObject({ target: { capability: 'state.set' } });
  expect(selectApproval?.[2]).toMatchObject({
    target: {
      capability: 'api.social-manager.projects.social.publications.approval.status',
      input: { runId: { capability: 'dataTable.rowActivate', path: 'payload.rowId' } },
    },
  });
  expect(pressTargets(manifest, 'approvals-approve')[0]).toMatchObject({
    capability: 'api.social-manager.projects.social.publications.approval.resolve',
    input: { runId: { capability: 'state.social-media-manager', path: 'approval.runId' } },
  });
  expect(pressTargets(manifest, 'approvals-reject')[0]).toMatchObject({
    capability: 'api.social-manager.projects.social.publications.approval.resolve',
    input: { approved: { value: false }, runId: { capability: 'state.social-media-manager' } },
  });
});
