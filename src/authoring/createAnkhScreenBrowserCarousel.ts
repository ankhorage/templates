import type { UiNode } from '@ankhorage/contracts';

/*** Create the non-looping, explicitly controlled Carousel shared by screen-browser presentations. */
export function createAnkhScreenBrowserCarousel(
  id: string,
  cards: readonly UiNode[],
  presentation?: 'card-pile',
): UiNode {
  return {
    id,
    type: 'Carousel',
    props: {
      autoPlay: false,
      loop: false,
      nextLabel: 'Show next screen',
      previousLabel: 'Show previous screen',
      ...(presentation === undefined ? {} : { presentation }),
      showArrows: true,
      showIndicators: true,
      transition: 'none',
    },
    children: [...cards],
  };
}
