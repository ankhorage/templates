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

function flatten(node: UiNode | undefined): readonly UiNode[] {
  return node ? [node, ...(node.children ?? []).flatMap(flatten)] : [];
}

function buttonLabels(node: UiNode | undefined) {
  return flatten(node)
    .filter(({ type }) => type === 'Button')
    .map(({ props }) => props?.children);
}
