import { expect, test } from 'bun:test';

import type { UiNode } from '@ankhorage/contracts';

import { createAnkhAuthoringConfiguration } from '../src/authoring';

type Input = Parameters<typeof createAnkhAuthoringConfiguration>[0];

const theme = {
  dark: { harmony: 'monochromatic' as const, primaryColor: '#312E81' },
  id: 'default',
  light: { harmony: 'monochromatic' as const, primaryColor: '#4F46E5' },
  name: 'Default',
};

const root = { id: 'root', props: {}, type: 'View' };
const screenRegistry = {
  settings: { id: 'settings', name: 'Settings', root },
  home: { description: 'Start here', id: 'home', name: 'Home', root, title: 'Welcome' },
};

const context = { input: { projectId: { kind: 'literal' as const, value: 'p1' } } };
const screenSelection = { capability: 'host.screen.select' as const, context };
const removal = {
  mutationCapabilities: { screenRemove: 'templates.manifest.screen.remove' as const },
  mutationContext: context,
};

const configure = (extra: Partial<Input> = {}) =>
  createAnkhAuthoringConfiguration({
    screenRegistry,
    statePaths: { screenRegistry: ['authoring', 'screens'], theme: ['authoring', 'theme'] },
    theme,
    ...extra,
  });

test('presents every screen identity in both responsive presentations', () => {
  const nodes = flatten(configure().screens.screens);

  for (const [surface, type, md] of [
    ['desktop', 'ContentRail', true],
    ['mobile', 'Carousel', false],
  ] as const) {
    const frame = nodes.find(({ id }) => id === `ankh-screen-browser-${surface}`);
    const cards = flatten(frame).find((node) => node.type === type)?.children;

    expect(frame?.props?.when).toEqual({ base: !md, md });
    expect(cards?.map(({ type: cardType }) => cardType)).toEqual(['Card', 'Card']);
    expect(cards?.map(({ children }) => children?.[0]?.props?.text)).toEqual(['home', 'settings']);
    expect(cards?.map(({ props }) => [props?.title, props?.description])).toEqual([
      ['Welcome', 'Start here'],
      ['Settings', 'Canonical screen ID: settings'],
    ]);
  }
});

test('submits each card action to its host capability with the canonical screen ID', () => {
  const { dataBindings } = configure({ ...removal, screenSelection });
  const screenId = { kind: 'literal' as const, value: 'home' };

  for (const surface of ['desktop', 'mobile']) {
    expect(dataBindings[`ankh-screen-select-${surface}-home`]?.events?.press).toEqual([
      { target: { capability: 'host.screen.select', input: { ...context.input, screenId } } },
    ]);
    expect(dataBindings[`ankh-screen-remove-${surface}-home`]?.events?.press).toEqual([
      {
        target: {
          capability: 'templates.manifest.screen.remove',
          input: { ...context.input, screenId },
        },
      },
    ]);
  }
});

test('offers selection without mutation authority or a request context', () => {
  const authored = configure({ screenSelection: { capability: 'host.screen.select' } });

  expect(buttonLabels(authored.screens.screens)).toEqual(Array(4).fill('Edit screen'));
  expect(authored.dataBindings['ankh-screen-select-desktop-home']?.events?.press).toEqual([
    {
      target: {
        capability: 'host.screen.select',
        input: { screenId: { kind: 'literal', value: 'home' } },
      },
    },
  ]);
});

test('renders no card action without the matching host input', () => {
  for (const partial of [
    {},
    { mutationCapabilities: removal.mutationCapabilities },
    { mutationContext: context },
  ]) {
    expect(buttonLabels(configure(partial).screens.screens)).toEqual([]);
  }
});

test('retains the blank screen creation controls beside the browser', () => {
  const authored = configure({
    mutationCapabilities: { screenCreate: 'templates.manifest.screen.create' },
    mutationContext: context,
    screenDraft: {
      capability: 'host.screen.draft',
      statePath: ['authoring', 'screenDraft'],
      value: { id: '', name: '', rootNodeId: '' },
    },
  });
  const ids = authored.screens.screens?.children?.map(({ id }) => id);

  expect(ids).toContain('ankh-screen-browser');
  expect(ids).toContain('ankh-screen-create');
  expect(flatten(authored.screens.screens).filter(({ type }) => type === 'TextInput')).toHaveLength(
    3,
  );
});

const collidingIds = [
  'home',
  'home-identity',
  'home-actions',
  'identity-desktop-home',
  'actions-mobile-home',
];
const collidingRegistry = Object.fromEntries(
  collidingIds.map((id) => [id, { id, name: id, root }]),
);

test('generates unique node IDs for screen IDs that resemble generated node roles', () => {
  const authored = configure({ ...removal, screenRegistry: collidingRegistry, screenSelection });
  const ids = flatten(authored.screens.screens).map(({ id }) => id);

  expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
});

test('keeps exact selection and removal requests for screen IDs that resemble node roles', () => {
  const { dataBindings } = configure({
    ...removal,
    screenRegistry: collidingRegistry,
    screenSelection,
  });

  for (const surface of ['desktop', 'mobile']) {
    for (const id of collidingIds) {
      const input = { ...context.input, screenId: { kind: 'literal' as const, value: id } };

      expect(dataBindings[`ankh-screen-select-${surface}-${id}`]?.events?.press).toEqual([
        { target: { capability: 'host.screen.select', input } },
      ]);
      expect(dataBindings[`ankh-screen-remove-${surface}-${id}`]?.events?.press).toEqual([
        { target: { capability: 'templates.manifest.screen.remove', input } },
      ]);
    }
  }
});

test('uses identity-first rows at every breakpoint when the host selects the list presentation', () => {
  const host = { ...removal, screenSelection };
  const rail = configure(host);
  const list = configure({ ...host, screenBrowserPresentation: 'vertical-list' });
  const listNodes = flatten(list.screens.screens);
  const find = (nodes: readonly UiNode[], id: string) => nodes.find((node) => node.id === id);
  const listNode = find(listNodes, 'ankh-screen-list');

  expect(find(listNodes, 'ankh-screen-browser-desktop')?.props?.when).toEqual({
    base: false,
    md: true,
  });
  expect(listNode?.type).toBe('View');
  expect(listNode?.props).toEqual({ direction: 'column', gap: 's' });
  expect(listNode?.children?.map(({ id }) => id)).toEqual([
    'ankh-screen-card-desktop-home',
    'ankh-screen-card-desktop-settings',
  ]);
  expect(listNodes.some(({ type }) => type === 'ContentRail')).toBe(false);
  expect(find(listNodes, 'ankh-screen-list-mobile')?.children?.map(({ id }) => id)).toEqual([
    'ankh-screen-card-mobile-home',
    'ankh-screen-card-mobile-settings',
  ]);
  expect(listNodes.some(({ type }) => type === 'Carousel')).toBe(false);
  expect(list.dataBindings).toEqual(rail.dataBindings);
  expect(list.routes).toEqual(rail.routes);
  expect(list.operationActions).toEqual(rail.operationActions);
  expect(list.ownerGaps).toEqual(rail.ownerGaps);
});

test('renders list rows with a screen identity and responsive authorized actions', () => {
  const authored = configure({
    ...removal,
    screenBrowserPresentation: 'vertical-list',
    screenSelection,
  });
  const list = flatten(authored.screens.screens).find(({ id }) => id === 'ankh-screen-list');
  const cards = list?.children ?? [];

  expect(cards.map(({ type }) => type)).toEqual(['View', 'View']);
  expect(cards.map(({ props }) => props)).toEqual([
    {
      align: { base: 'stretch', md: 'center' },
      direction: { base: 'column', md: 'row' },
      gap: 's',
      justify: 'space-between',
      wrap: 'wrap',
    },
    {
      align: { base: 'stretch', md: 'center' },
      direction: { base: 'column', md: 'row' },
      gap: 's',
      justify: 'space-between',
      wrap: 'wrap',
    },
  ]);
  expect(cards.map(({ children }) => children?.[0]?.children?.[1]?.props?.text)).toEqual([
    'home',
    'settings',
  ]);
  for (const card of cards) {
    const actions = card.children?.[1];

    expect(actions?.type).toBe('ActionGroup');
    expect(actions?.props).toEqual({ align: 'stretch', gap: 's', orientation: 'responsive' });
    expect(buttonLabels(actions)).toEqual(['Edit screen', 'Remove']);
  }
});

test('keeps the ContentRail as the default desktop presentation', () => {
  expect(configure({ screenBrowserPresentation: 'content-rail' })).toEqual(configure());
});

test('uses the released responsive card-pile Carousel presentation only when the host requests it', () => {
  const rail = configure({ ...removal, screenSelection });
  const cardPile = configure({
    ...removal,
    screenBrowserPresentation: 'card-pile',
    screenSelection,
  });
  const railNodes = flatten(rail.screens.screens);
  const cardPileNodes = flatten(cardPile.screens.screens);

  expect(findNode(cardPileNodes, 'ankh-screen-browser-desktop')?.props?.when).toEqual({
    base: false,
    md: true,
  });
  expectCardPile(cardPileNodes, 'ankh-screen-card-pile-frame', 'ankh-screen-card-pile', [
    'ankh-screen-card-desktop-home',
    'ankh-screen-card-desktop-settings',
  ]);
  expectCardPile(
    cardPileNodes,
    'ankh-screen-card-pile-mobile-frame',
    'ankh-screen-card-pile-mobile',
    ['ankh-screen-card-mobile-home', 'ankh-screen-card-mobile-settings'],
  );
  expect(findNode(cardPileNodes, 'ankh-screen-card-pile')?.children).toEqual(
    findNode(railNodes, 'ankh-screen-rail')?.children,
  );
  expect(cardPile.dataBindings).toEqual(rail.dataBindings);
  expect(cardPile.routes).toEqual(rail.routes);
  expect(cardPile.operationActions).toEqual(rail.operationActions);
  expect(cardPile.ownerGaps).toEqual(rail.ownerGaps);
});

function flatten(node: UiNode | undefined): readonly UiNode[] {
  return node ? [node, ...(node.children ?? []).flatMap(flatten)] : [];
}

function findNode(nodes: readonly UiNode[], id: string) {
  return nodes.find((node) => node.id === id);
}

function expectCardPile(
  nodes: readonly UiNode[],
  frameId: string,
  carouselId: string,
  cardIds: readonly string[],
) {
  expect(findNode(nodes, frameId)?.props).toEqual({ flex: 1, minHeight: 0 });
  expect(findNode(nodes, carouselId)).toMatchObject({
    props: {
      autoPlay: false,
      loop: false,
      presentation: 'card-pile',
      showArrows: true,
      showIndicators: true,
      transition: 'none',
    },
    type: 'Carousel',
  });
  expect(findNode(nodes, carouselId)?.children?.map(({ id }) => id)).toEqual(cardIds);
}

function buttonLabels(node: UiNode | undefined) {
  return flatten(node)
    .filter(({ type }) => type === 'Button')
    .map(({ props }) => props?.children);
}
