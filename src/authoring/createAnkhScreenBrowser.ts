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
import { createAnkhMobileScreenBrowserFrame } from './createAnkhMobileScreenBrowserFrame.js';
import { createAnkhScreenBrowserCarousel } from './createAnkhScreenBrowserCarousel.js';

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

/***
 * Present the screen registry as cards in a ContentRail or card pile, or as identity-first list
 * rows. The responsive presentation stays consistent across desktop and mobile. Entries offer
 * selection and removal only for the host capabilities supplied, and never reordering, because
 * `ScreenRegistry` publishes no ordered semantics.
 */
export function createAnkhScreenBrowser(
  screenRegistry: ScreenRegistry,
  input: ScreenBrowserInput,
): { readonly bindings: ComponentDataBindingRegistry; readonly node: UiNode } {
  const screens = Object.values(screenRegistry).sort((left, right) =>
    left.id.localeCompare(right.id),
  );
  const actions = screenActions(input);
  const presentation = input.screenBrowserPresentation;
  const desktop = screens.map((screen) =>
    createScreenEntry('desktop', screen, actions, presentation),
  );
  const mobile = screens.map((screen) =>
    createScreenEntry('mobile', screen, actions, presentation),
  );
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
          presentation,
          desktop.map(({ node }) => node),
        ),
        createAnkhMobileScreenBrowserFrame(
          presentation,
          mobile.map(({ node }) => node),
        ),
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
      ? createList('ankh-screen-list', cards)
      : presentation === 'card-pile'
        ? createCardPile('ankh-screen-card-pile-frame', 'ankh-screen-card-pile', cards)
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
function createList(id: string, entries: readonly UiNode[]): UiNode {
  return {
    id,
    type: 'View',
    props: { direction: 'column', gap: 's' },
    children: [...entries],
  };
}

/*** Let ZORA's released card-pile Carousel fill the available panel without a fixed viewport height. */
function createCardPile(frameId: string, carouselId: string, cards: readonly UiNode[]): UiNode {
  return {
    id: frameId,
    type: 'View',
    props: { flex: 1, minHeight: 0 },
    children: [createAnkhScreenBrowserCarousel(carouselId, cards, 'card-pile')],
  };
}

/***
 * Render a screen entry in the host-selected presentation. Every generated node ID is a fixed role
 * and surface followed by the screen ID, so no screen ID can collide with another.
 */
function createScreenEntry(
  surface: Surface,
  screen: ScreenRegistry[string],
  actions: readonly ScreenAction[],
  presentation: AnkhAuthoringScreenBrowserPresentation | undefined,
) {
  if (presentation === 'vertical-list') return createListEntry(surface, screen, actions);
  return createCard(surface, screen, actions);
}

/*** Render one compact, identity-first row so a vertical list is not a stack of cards. */
function createListEntry(
  surface: Surface,
  screen: ScreenRegistry[string],
  actions: readonly ScreenAction[],
) {
  const actionGroup = createScreenActionGroup(surface, screen.id, actions);
  const node: UiNode = {
    id: `ankh-screen-card-${surface}-${screen.id}`,
    type: 'View',
    props: {
      align: { base: 'stretch', md: 'center' },
      direction: { base: 'column', md: 'row' },
      gap: 's',
      justify: 'space-between',
      wrap: 'wrap',
    },
    children: [
      {
        id: `ankh-screen-summary-${surface}-${screen.id}`,
        type: 'View',
        props: { flex: 1, gap: 'xs' },
        children: [
          {
            id: `ankh-screen-title-${surface}-${screen.id}`,
            type: 'Text',
            props: { text: screen.title ?? screen.name, variant: 'body' },
          },
          {
            id: `ankh-screen-identity-${surface}-${screen.id}`,
            type: 'Text',
            props: { text: screen.id, variant: 'caption' },
          },
        ],
      },
      actionGroup.node,
    ],
  };
  return { controls: actionGroup.controls, node };
}

/*** Render one screen as a regular card for rail and card-pile presentations. */
function createCard(
  surface: Surface,
  screen: ScreenRegistry[string],
  actions: readonly ScreenAction[],
) {
  const actionGroup = createScreenActionGroup(surface, screen.id, actions);
  const node: UiNode = {
    id: `ankh-screen-card-${surface}-${screen.id}`,
    type: 'Card',
    props: {
      description: screen.description ?? `Canonical screen ID: ${screen.id}`,
      title: screen.title ?? screen.name,
      tone: 'outline',
    },
    children: [
      {
        id: `ankh-screen-identity-${surface}-${screen.id}`,
        type: 'Text',
        props: { text: screen.id, variant: 'caption' },
      },
      actionGroup.node,
    ],
  };
  return { controls: actionGroup.controls, node };
}

/*** Create the responsive authorized action group shared by each screen presentation. */
function createScreenActionGroup(
  surface: Surface,
  screenId: string,
  actions: readonly ScreenAction[],
): { readonly controls: readonly ScreenControl[]; readonly node: UiNode } {
  const controls = actions.map((action) => createButton(surface, screenId, action));
  return {
    controls,
    node: {
      id: `ankh-screen-actions-${surface}-${screenId}`,
      type: 'ActionGroup',
      props: { align: 'stretch', gap: 's', orientation: 'responsive' },
      children: controls.map((control) => control.node),
    },
  };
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
