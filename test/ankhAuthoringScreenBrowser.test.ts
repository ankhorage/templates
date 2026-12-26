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

test('stacks the desktop cards vertically when the host selects the list presentation', () => {
  const host = { ...removal, screenSelection };
  const rail = configure(host);
  const list = configure({ ...host, screenBrowserPresentation: 'vertical-list' });
  const railNodes = flatten(rail.screens.screens);
  const listNodes = flatten(list.screens.screens);
  const find = (nodes: readonly UiNode[], id: string) => nodes.find((node) => node.id === id);
  const listNode = find(listNodes, 'ankh-screen-list');

  expect(find(listNodes, 'ankh-screen-browser-desktop')?.props?.when).toEqual({
    base: false,
    md: true,
  });
  expect(listNode?.type).toBe('View');
  expect(listNode?.props).toEqual({ direction: 'column', gap: 's' });
  expect(listNode?.children?.map(({ id }) => id)).toEqual(
    find(railNodes, 'ankh-screen-rail')?.children?.map(({ id }) => id),
  );
  expect(listNodes.some(({ type }) => type === 'ContentRail')).toBe(false);
  expect(find(listNodes, 'ankh-screen-browser-mobile')).toEqual(
    find(railNodes, 'ankh-screen-browser-mobile'),
  );
  expect(list.dataBindings).toEqual(rail.dataBindings);
  expect(list.routes).toEqual(rail.routes);
  expect(list.operationActions).toEqual(rail.operationActions);
  expect(list.ownerGaps).toEqual(rail.ownerGaps);
});

test('renders compact list cards with title, identity and actions that wrap', () => {
  const authored = configure({
    ...removal,
    screenBrowserPresentation: 'vertical-list',
    screenSelection,
  });
  const list = flatten(authored.screens.screens).find(({ id }) => id === 'ankh-screen-list');
  const cards = list?.children ?? [];

  expect(cards.map(({ props }) => props)).toEqual([
    { compact: true, title: 'Welcome', tone: 'outline' },
    { compact: true, title: 'Settings', tone: 'outline' },
  ]);
  expect(cards.map(({ children }) => children?.[0]?.props?.text)).toEqual(['home', 'settings']);
  for (const card of cards) {
    const actions = card.children?.[1];

    expect(actions?.props).toEqual({ direction: 'row', gap: 's', wrap: 'wrap' });
    expect(buttonLabels(actions)).toEqual(['Edit screen', 'Remove']);
  }
});

test('keeps the ContentRail as the default desktop presentation', () => {
  expect(configure({ screenBrowserPresentation: 'content-rail' })).toEqual(configure());
});

test('uses the released card-pile Carousel presentation only when the host requests it', () => {
  const rail = configure({ ...removal, screenSelection });
  const cardPile = configure({
    ...removal,
    screenBrowserPresentation: 'card-pile',
    screenSelection,
  });
  const railNodes = flatten(rail.screens.screens);
  const cardPileNodes = flatten(cardPile.screens.screens);
  const find = (nodes: readonly UiNode[], id: string) => nodes.find((node) => node.id === id);

  expect(find(cardPileNodes, 'ankh-screen-browser-desktop')?.props?.when).toEqual({
    base: false,
    md: true,
  });
  expect(find(cardPileNodes, 'ankh-screen-card-pile-frame')?.props).toEqual({ height: 320 });
  expect(find(cardPileNodes, 'ankh-screen-card-pile')).toMatchObject({
    children: find(railNodes, 'ankh-screen-rail')?.children,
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
  expect(find(cardPileNodes, 'ankh-screen-browser-mobile')).toEqual(
    find(railNodes, 'ankh-screen-browser-mobile'),
  );
  expect(cardPile.dataBindings).toEqual(rail.dataBindings);
  expect(cardPile.routes).toEqual(rail.routes);
  expect(cardPile.operationActions).toEqual(rail.operationActions);
  expect(cardPile.ownerGaps).toEqual(rail.ownerGaps);
});

function flatten(node: UiNode | undefined): readonly UiNode[] {
  return node ? [node, ...(node.children ?? []).flatMap(flatten)] : [];
}

function buttonLabels(node: UiNode | undefined) {
  return flatten(node)
    .filter(({ type }) => type === 'Button')
    .map(({ props }) => props?.children);
}
