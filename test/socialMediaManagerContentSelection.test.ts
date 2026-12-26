import { expect, test } from 'bun:test';

import type { BindingValue } from '@ankhorage/contracts';

import { channel, type ComposerHost, createHost, draft } from './socialMediaManagerComposerHost';

const CONTENT_SLOT = 'social-manager.projects.social.content.list';
const PUBLICATION = { draftId: 'draft-1', id: 'publication:run-1', kind: 'publication' };
const DRAFT = { draftId: 'draft-2', id: 'draft:draft-2', kind: 'draft' };
const ROWS = [PUBLICATION, DRAFT];

/*** Activate one Content Hub row by its stable table identity. */
function activate(host: ComposerHost, rowId: string) {
  return host.dispatch('content-draft-table', 'rowActivate', { rowId }, 'dataTable.rowActivate');
}

/*** Create a host that lists one publication and one current draft. */
function contentHost(responses: Readonly<Record<string, BindingValue>> = {}) {
  const host = createHost({ 'content.list': ROWS, ...responses });
  host.seed(CONTENT_SLOT, ROWS);
  return host;
}

test('Activating a publication selects its stable identity without reading a draft', async () => {
  const host = contentHost();

  await activate(host, PUBLICATION.id);

  expect(host.read('content.selection')).toEqual([PUBLICATION]);
  expect(host.read('content.selectedRowId')).toBe(PUBLICATION.id);
  expect(host.read('content.editorMode')).toBe('publication');
  expect(host.prop('content-publication-details', 'when')).toBe(true);
  expect(host.operations()).toEqual([]);
});

test('Opening a draft after a publication replaces the publication selection', async () => {
  const host = contentHost({
    'drafts.read': draft({ title: 'Saved', destinations: [channel] }, 3, DRAFT.draftId),
    'connections.destinations.list': [],
  });
  await activate(host, PUBLICATION.id);

  await activate(host, DRAFT.id);

  expect(host.read('content.selection')).toEqual([DRAFT]);
  expect(host.read('content.selectedRowId')).toBe(DRAFT.id);
  expect(host.read('content.editorMode')).toBe('draft');
  expect(host.prop('content-publication-details', 'when')).toBe(false);
});

test('A failed draft read keeps the previously selected publication', async () => {
  const host = contentHost();
  await activate(host, PUBLICATION.id);
  host.failing.add('drafts.read');

  await activate(host, DRAFT.id);

  expect(host.read('content.selection')).toEqual([PUBLICATION]);
  expect(host.read('content.selectedRowId')).toBe(PUBLICATION.id);
  expect(host.prop('content-publication-details', 'when')).toBe(true);
});

test('A refresh keeps a listed publication and clears one the host no longer returns', async () => {
  const host = contentHost();
  await activate(host, PUBLICATION.id);

  await host.dispatch('content-back-to-list');
  expect(host.read('content.selection')).toEqual([PUBLICATION]);

  host.respond('content.list', [DRAFT]);
  await host.dispatch('content-back-to-list');

  expect(host.read('content.selection')).toBeUndefined();
  expect(host.read('content.selectedRowId')).toBeUndefined();
  expect(host.read('content.editorMode')).toBe('new');
  expect(host.read('content.activePane')).toBe('master');
});
