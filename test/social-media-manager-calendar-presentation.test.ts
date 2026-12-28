import { expect, test } from 'bun:test';

import type { UiNode } from '@ankhorage/contracts';

import { resolveTemplate } from '../src/index';

/*** Find a node by its stable component identity. */
function findNode(node: UiNode, id: string): UiNode | undefined {
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const found = findNode(child, id);
    if (found !== undefined) return found;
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

  expectCalendarPresentation(findNode(calendar.root, 'calendar-schedule'));
});

test('Calendar places the shared composer beside its queue and preserves read-only details', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const root = manifest.screens.calendar?.root;
  if (root === undefined) throw new Error('Missing Social Media Manager calendar screen.');
  const side = findNode(root, 'calendar-history-column');
  if (side === undefined) throw new Error('Missing Calendar side panel.');

  for (const id of [
    'calendar-composer-pane',
    'composer-title-input',
    'calendar-composer-schedule-note',
    'calendar-publication-details',
    'calendar-publication-clear-selection',
  ])
    expect(findNode(side, id)).toBeDefined();
  expect(manifest.dataBindings?.['calendar-composer-pane']?.props).toHaveProperty('when');
  expect(manifest.dataBindings?.['calendar-composer-schedule-note']?.props).toHaveProperty('text');
});
