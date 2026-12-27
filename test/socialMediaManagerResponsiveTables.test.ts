import { expect, test } from 'bun:test';

import { resolveTemplate } from '../src/index';

test('Social Media Manager narrow tables show one column with the wide table bindings', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const bindings = new Map(Object.entries(manifest.dataBindings ?? {}));
  const serialized = JSON.stringify(manifest.screens);
  const compactIds = [...serialized.matchAll(/"id":"([a-z-]+)-compact","type":"DataTable"/g)].map(
    (match) => match[1] ?? '',
  );

  expect(compactIds).toContain('content-draft-table');
  expect(compactIds).toContain('approvals-table');
  expect(compactIds).toContain('scheduled-queue');
  for (const id of compactIds) {
    const wide = bindings.get(id);
    expect(bindings.get(`${id}-compact`)).toEqual(
      wide === undefined ? undefined : { ...wide, componentId: `${id}-compact` },
    );
  }
});
