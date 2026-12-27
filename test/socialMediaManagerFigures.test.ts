import { expect, test } from 'bun:test';

import { createHost } from './socialMediaManagerComposerHost';

const CALENDAR = 'social-manager.projects.social.publications.calendar.list';
const MEDIA = 'social-manager.projects.social.media.list';
const CONNECTIONS = 'social-manager.projects.social.connections.list';

test('Social Media Manager never reports an unread host list as zero', () => {
  const host = createHost();

  for (const id of ['more-pending-count', 'more-channel-count', 'more-media-count']) {
    expect(host.prop(id, 'value')).toBe('—');
  }
});

test('Social Media Manager counts only the records the host returned', () => {
  const host = createHost();
  const publication = (id: string, approvalStatus: string) => ({
    id,
    metadata: { approvalStatus },
    range: { start: '2026-12-26T09:00:00Z' },
    title: id,
  });
  host.seed(CALENDAR, [publication('run-1', 'pending'), publication('run-2', 'approved')]);
  host.seed(MEDIA, []);
  host.seed(CONNECTIONS, [
    { id: 'connection-1', status: 'connected' },
    { id: 'connection-2', status: 'disconnected' },
  ]);

  expect(host.prop('more-pending-count', 'value')).toBe('1');
  expect(host.prop('more-channel-count', 'value')).toBe('1');
  expect(host.prop('more-media-count', 'value')).toBe('0');
});
