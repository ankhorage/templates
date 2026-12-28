import { expect, test } from 'bun:test';

import type { UiNode } from '@ankhorage/contracts';

import { resolveTemplate } from '../src/index';

/*** Find the Calendar node while preserving the manifest's stable component identities. */
function findCalendar(node: UiNode): UiNode | undefined {
  if (node.id === 'calendar-schedule') return node;
  for (const child of node.children ?? []) {
    const calendar = findCalendar(child);
    if (calendar !== undefined) return calendar;
  }
  return undefined;
}

/*** Assert the released Calendar presentation contract without changing host data projections. */
function expectCalendarPresentation(calendar: UiNode | undefined): void {
  expect(calendar).toMatchObject({
    type: 'Calendar',
    props: {
      availableViews: ['week', 'agenda'],
      density: 'compact',
      navigation: 'arrows',
      showToday: true,
      weekLayout: 'fit',
      eventPresentation: {
        provider: 'metadata.provider',
        providerIcons: { facebook: { name: 'logo-facebook', provider: 'Ionicons' } },
        providerLabels: { facebook: 'Facebook Pages' },
        status: 'status',
        statusColors: { running: 'info', succeeded: 'success' },
        statusLabels: { running: 'Publishing', succeeded: 'Published' },
      },
    },
  });
}

test('Social Media Manager uses released Calendar scheduling presentation', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { calendar } = manifest.screens;
  if (calendar === undefined) throw new Error('Missing Social Media Manager calendar screen.');

  expectCalendarPresentation(findCalendar(calendar.root));
});
