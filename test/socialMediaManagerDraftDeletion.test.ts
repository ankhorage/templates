import { describe, expect, test } from 'bun:test';

import { createHost, tick } from './socialMediaManagerComposerHost';

const DELETE = 'drafts.delete';
const OPENED = {
  content: {
    editorMode: 'draft',
    activePane: 'detail',
    selectedRowId: 'draft-1',
    selection: { rowId: 'draft-1' },
  },
  draft: { id: 'draft-1', text: 'Caption', title: 'Launch' },
};

/*** Ask for and confirm the deletion of the opened draft. */
async function confirmDeletion(host: ReturnType<typeof createHost>): Promise<void> {
  await host.dispatch('composer-delete-draft', 'press', {}, 'button.press');
  await host.dispatch('composer-delete-confirm', 'press', {}, 'button.press');
}

describe('Social Media Manager draft deletion', () => {
  test('asks for confirmation before calling the host', async () => {
    const host = createHost({}, OPENED);

    await host.dispatch('composer-delete-draft', 'press', {}, 'button.press');

    expect(host.read('draft.deleteRequestId')).toBe('draft-1');
    expect(host.operations()).not.toContain('drafts.delete');
  });

  test('keeps the draft when the user declines', async () => {
    const host = createHost({}, OPENED);

    await host.dispatch('composer-delete-draft', 'press', {}, 'button.press');
    await host.dispatch('composer-delete-keep', 'press', {}, 'button.press');

    expect(host.read('draft.deleteRequestId')).toBeUndefined();
    expect(host.read('draft.id')).toBe('draft-1');
  });
});

describe('Social Media Manager draft deletion outcomes', () => {
  test('clears the editor and re-reads the drafts after the host confirms', async () => {
    const host = createHost({}, OPENED);
    host.respond(DELETE, null);

    await confirmDeletion(host);

    expect(host.operations()).toContain('drafts.delete');
    expect(host.operations()).toContain('drafts.list');
    expect(host.read('draft.id')).toBeUndefined();
    expect(host.read('draft.title')).toBe('');
    expect(host.read('content.selectedRowId')).toBeUndefined();
    expect(host.read('content.selection')).toBeUndefined();
    expect(host.read('content.editorMode')).toBe('new');
    expect(host.read('content.activePane')).toBe('master');
  });

  test('preserves the draft and selection when deletion fails', async () => {
    const host = createHost({}, OPENED);
    host.failing.add(DELETE);

    await confirmDeletion(host);

    expect(host.operations()).not.toContain('drafts.list');
    expect(host.read('content')).toEqual(OPENED.content);
    expect(host.read('draft')).toMatchObject(OPENED.draft);
  });

  test('keeps a draft opened while the deletion was still running', async () => {
    const host = createHost({}, OPENED);
    host.respond(DELETE, null);
    const release = host.hold(DELETE);

    await host.dispatch('composer-delete-draft', 'press', {}, 'button.press');
    const deletion = host.dispatch('composer-delete-confirm', 'press', {}, 'button.press');
    await tick();
    host.write('draft.id', 'draft-2');
    release();
    await deletion;

    expect(host.read('draft.id')).toBe('draft-2');
    expect(host.read('content.editorMode')).toBe('draft');
  });
});

describe('Social Media Manager refused draft deletion', () => {
  test.each([
    [
      'draft_has_active_publication',
      'The draft was not deleted because it has an active publication.',
    ],
    ['draft_busy', 'The draft was not deleted because another deletion is in progress.'],
    ['draft_unlisted', 'The draft was not deleted. It is unchanged.'],
  ])('explains a deletion refused with %s and keeps the draft', async (code, message) => {
    const host = createHost({}, OPENED);
    host.refuse(DELETE, code);

    await confirmDeletion(host);

    expect(host.prop('composer-delete-feedback', 'text')).toBe(message);
    expect(host.operations()).not.toContain('drafts.list');
    expect(host.read('content')).toEqual(OPENED.content);
    expect(host.read('draft')).toMatchObject(OPENED.draft);
  });

  test('reports a failure without a code without claiming a reason', async () => {
    const host = createHost({}, OPENED);
    host.failing.add(DELETE);

    await confirmDeletion(host);

    expect(host.prop('composer-delete-feedback', 'text')).toBe(
      'The draft was not deleted. It is unchanged.',
    );
  });
});
