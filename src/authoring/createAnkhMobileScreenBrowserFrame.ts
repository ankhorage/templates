import type { UiNode } from '@ankhorage/contracts';

import type { AnkhAuthoringScreenBrowserPresentation } from '../types/ankh-authoring.js';

import { createAnkhScreenBrowserCarousel } from './createAnkhScreenBrowserCarousel.js';

/*** Preserve the host-selected screen-browser presentation below the `md` breakpoint. */
export function createAnkhMobileScreenBrowserFrame(
  presentation: AnkhAuthoringScreenBrowserPresentation | undefined,
  entries: readonly UiNode[],
): UiNode {
  return {
    id: 'ankh-screen-browser-mobile',
    type: 'View',
    props: { gap: 's', when: { base: true, md: false } },
    children: [
      { id: 'ankh-screen-browser-hint', type: 'Text', props: { text: mobileHint(presentation) } },
      createMobilePresentation(presentation, entries),
    ],
  };
}

/*** Give the selected mobile presentation an instruction that matches its available interaction. */
function mobileHint(presentation: AnkhAuthoringScreenBrowserPresentation | undefined): string {
  if (presentation === 'vertical-list') return 'Choose a screen to edit it.';
  return 'Swipe or use the arrows to browse screens.';
}

/*** Keep the mobile projection structurally aligned with the host-selected presentation. */
function createMobilePresentation(
  presentation: AnkhAuthoringScreenBrowserPresentation | undefined,
  entries: readonly UiNode[],
): UiNode {
  if (presentation === 'vertical-list') return createList(entries);
  if (presentation === 'card-pile') return createCardPile(entries);
  return {
    id: 'ankh-screen-carousel-frame',
    type: 'View',
    props: { flex: 1, minHeight: 0 },
    children: [createAnkhScreenBrowserCarousel('ankh-screen-carousel', entries)],
  };
}

/*** Render the mobile identity-first list without carousel controls. */
function createList(entries: readonly UiNode[]): UiNode {
  return {
    id: 'ankh-screen-list-mobile',
    type: 'View',
    props: { direction: 'column', gap: 's' },
    children: [...entries],
  };
}

/*** Let the released card-pile Carousel fill the available mobile panel. */
function createCardPile(entries: readonly UiNode[]): UiNode {
  return {
    id: 'ankh-screen-card-pile-mobile-frame',
    type: 'View',
    props: { flex: 1, minHeight: 0 },
    children: [
      createAnkhScreenBrowserCarousel('ankh-screen-card-pile-mobile', entries, 'card-pile'),
    ],
  };
}
