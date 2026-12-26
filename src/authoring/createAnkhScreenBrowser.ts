import type {
  BindingInputMap,
  ComponentDataBinding,
  ComponentDataBindingRegistry,
  ScreenRegistry,
  UiNode,
} from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';

import type {
  AnkhAuthoringMutationCapabilities,
  AnkhAuthoringMutationContext,
  AnkhAuthoringScreenBrowserPresentation,
  AnkhAuthoringScreenSelection,
} from '../types/ankh-authoring.js';

import { createAnkhAuthoringActionControl } from './createAnkhAuthoringActionControl.js';
import { createAnkhAuthoringFeedback } from './createAnkhAuthoringFeedback.js';

interface ScreenBrowserInput {
  readonly mutationCapabilities?: AnkhAuthoringMutationCapabilities;
  readonly mutationContext?: AnkhAuthoringMutationContext;
  readonly screenBrowserPresentation?: AnkhAuthoringScreenBrowserPresentation;
  readonly screenSelection?: AnkhAuthoringScreenSelection;
}

interface ScreenAction {
  readonly capability: Capability['id'];
  readonly context: BindingInputMap;
  readonly label: string;
  readonly operation: 'remove' | 'select';
}

interface ScreenControl {
  readonly binding: ComponentDataBinding;
  readonly node: UiNode;
}

type Surface = 'desktop' | 'mobile';
type CardDensity = 'compact' | 'regular';

/***
 * Present the screen registry as one card per screen, in a ContentRail, a host-selected ZORA card
 * pile, or an opted-in vertical list from the `md` breakpoint and a Carousel below it. Vertical list
 * cards are compact and omit the screen description. Cards offer selection and removal only for the host capabilities supplied,
 * and never reordering, because `ScreenRegistry` publishes no ordered semantics.
 */
export function createAnkhScreenBrowser(
  screenRegistry: ScreenRegistry,
  input: ScreenBrowserInput,
): { readonly bindings: ComponentDataBindingRegistry; readonly node: UiNode } {
  const screens = Object.values(screenRegistry).sort((left, right) =>
    left.id.localeCompare(right.id),
  );
  const actions = screenActions(input);
  const density = input.screenBrowserPresentation === 'vertical-list' ? 'compact' : 'regular';
  const desktop = screens.map((screen) => createCard('desktop', screen, actions, density));
  const mobile = screens.map((screen) => createCard('mobile', screen, actions, 'regular'));
  const feedback = createAnkhAuthoringFeedback('ankh-screen-browser-feedback');
  return {
    bindings: Object.fromEntries(
      [feedback, ...[...desktop, ...mobile].flatMap((card) => card.controls)].map(({ binding }) => [
        binding.componentId,
        binding,
      ]),
    ),
    node: {
      id: 'ankh-screen-browser',
      type: 'View',
      props: { gap: 's' },
      children: [
        feedback.node,
        createDesktopFrame(
          input.screenBrowserPresentation,
          desktop.map(({ node }) => node),
        ),
        createMobileCarousel(mobile.map(({ node }) => node)),
        {
          id: 'ankh-screen-browser-note',
          type: 'Text',
          props: {
            text: 'Cards are sorted by canonical screen ID for presentation only. Reordering and drag are unavailable because ScreenRegistry does not publish ordered owner semantics.',
            variant: 'caption',
          },
        },
      ],
    },
  };
}

/*** Offer each card action only with its host capability; removal also needs its request context. */
function screenActions(input: ScreenBrowserInput): readonly ScreenAction[] {
  const { mutationCapabilities, mutationContext, screenSelection } = input;
  const removal = mutationCapabilities?.screenRemove;
  const select: readonly ScreenAction[] =
    screenSelection === undefined
      ? []
      : [
          {
            capability: screenSelection.capability,
            context: screenSelection.context?.input ?? {},
            label: 'Edit screen',
            operation: 'select',
          },
        ];
  const remove: readonly ScreenAction[] =
    removal === undefined || mutationContext === undefined
      ? []
      : [
          {
            capability: removal,
            context: mutationContext.input,
            label: 'Remove',
            operation: 'remove',
          },
        ];
  return [...select, ...remove];
}

/*** Keep the wide presentation from the `md` breakpoint upwards, as a rail unless the host chooses a list or card pile. */
function createDesktopFrame(
  presentation: AnkhAuthoringScreenBrowserPresentation | undefined,
  cards: readonly UiNode[],
): UiNode {
  const desktopPresentation =
    presentation === 'vertical-list'
      ? createList(cards)
      : presentation === 'card-pile'
        ? createCardPile(cards)
        : createRail(cards);
  return {
    id: 'ankh-screen-browser-desktop',
    type: 'View',
    props: { when: { base: false, md: true } },
    children: [desktopPresentation],
  };
}

/*** Scroll the cards horizontally with previous and next controls. */
function createRail(cards: readonly UiNode[]): UiNode {
  return {
    id: 'ankh-screen-rail',
    type: 'ContentRail',
    props: {
      accessibilityLabel: 'Screen cards',
      itemSize: 'wide',
      nextLabel: 'Show next screen card',
      previousLabel: 'Show previous screen card',
      showControls: true,
    },
    children: [...cards],
  };
}

/*** Stack the cards at the panel width; the surrounding host owns vertical scrolling. */
function createList(cards: readonly UiNode[]): UiNode {
  return {
    id: 'ankh-screen-list',
    type: 'View',
    props: { direction: 'column', gap: 's' },
    children: [...cards],
  };
}

/*** Arrange the active and following desktop cards through ZORA's released card-pile Carousel presentation. */
function createCardPile(cards: readonly UiNode[]): UiNode {
  return {
    id: 'ankh-screen-card-pile-frame',
    type: 'View',
    props: { height: 320 },
    children: [createCarousel('ankh-screen-card-pile', cards, 'card-pile')],
  };
}

/*** Keep the narrow presentation in a swipeable, arrow-controlled Carousel below `md`. */
function createMobileCarousel(cards: readonly UiNode[]): UiNode {
  return {
    id: 'ankh-screen-browser-mobile',
    type: 'View',
    props: { gap: 's', when: { base: true, md: false } },
    children: [
      {
        id: 'ankh-screen-browser-hint',
        type: 'Text',
        props: { text: 'Swipe or use the arrows to browse screens.' },
      },
      {
        id: 'ankh-screen-carousel-frame',
        type: 'View',
        props: { height: 320 },
        children: [createCarousel('ankh-screen-carousel', cards)],
      },
    ],
  };
}

/*** Reuse the canonical Carousel configuration while allowing the desktop card-pile presentation. */
function createCarousel(id: string, cards: readonly UiNode[], presentation?: 'card-pile'): UiNode {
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

/***
 * Render one canonical screen identity as a card with its available actions. Every generated node ID
 * is a fixed role and surface followed by the screen ID, so no screen ID can collide with another.
 * A compact card drops the description to stay short and wraps its actions inside a narrow panel.
 */
function createCard(
  surface: Surface,
  screen: ScreenRegistry[string],
  actions: readonly ScreenAction[],
  density: CardDensity,
) {
  const controls = actions.map((action) => createButton(surface, screen.id, action));
  const node: UiNode = {
    id: `ankh-screen-card-${surface}-${screen.id}`,
    type: 'Card',
    props: {
      ...(density === 'compact'
        ? { compact: true }
        : { description: screen.description ?? `Canonical screen ID: ${screen.id}` }),
      title: screen.title ?? screen.name,
      tone: 'outline',
    },
    children: [
      {
        id: `ankh-screen-identity-${surface}-${screen.id}`,
        type: 'Text',
        props: { text: screen.id, variant: 'caption' },
      },
      {
        id: `ankh-screen-actions-${surface}-${screen.id}`,
        type: 'View',
        props: { direction: 'row', gap: 's', ...(density === 'compact' && { wrap: 'wrap' }) },
        children: controls.map((control) => control.node),
      },
    ],
  };
  return { controls, node };
}

/*** Submit one card action with its host context and the card's canonical screen ID. */
function createButton(surface: Surface, screenId: string, action: ScreenAction): ScreenControl {
  const control = createAnkhAuthoringActionControl({
    capability: action.capability,
    id: `ankh-screen-${action.operation}-${surface}-${screenId}`,
    input: { ...action.context, screenId: { kind: 'literal', value: screenId } },
    label: action.label,
  });
  return {
    binding: control.binding,
    node: { ...control.node, props: { ...control.node.props, size: 's', variant: 'outline' } },
  };
}
