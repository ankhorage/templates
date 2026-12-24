import { describe, expect, test } from 'bun:test';

import {
  type AppManifest,
  type ComponentDataBindingRegistry,
  parseAppManifest,
  type ThemeConfig,
  type UiNode,
} from '@ankhorage/contracts';
import { isRecord } from '@ankhorage/utility/object';

import {
  type AnkhAuthoringDraftMutationRequest,
  applyAnkhAuthoringDraftMutation,
  applyManifestThemeMutation,
  createAnkhAuthoringConfiguration,
  updateManifestUiNodeProperty,
} from '../src/authoring';

const MODE = { harmony: 'analogous', primaryColor: '#3366ff' } as const;
const LEGACY: ThemeConfig = { dark: MODE, id: 'base', light: MODE, name: 'Base' };
const THEME: ThemeConfig = {
  ...LEGACY,
  colors: {
    definitions: { ink: '#111111' },
    mapping: { dark: { strategy: 'generated' }, light: { roles: {}, strategy: 'manual' } },
  },
};
const SWATCH = { alpha: 0.4, color: 'ink', step: 500 } as const;
const TIMELINE_ITEMS = [{ marker: 'media://dot', status: 'primary', title: 'One' }];

const NODES: readonly UiNode[] = [
  { id: 'card', type: 'Card' },
  { id: 'ring', type: 'ProgressRing' },
  { id: 'picker', type: 'ColorPicker' },
  { id: 'timeline', props: { items: TIMELINE_ITEMS }, type: 'Timeline' },
];

/*** Build a manifest whose active theme carries one named color and whose screen holds the nodes. */
function manifest(theme: ThemeConfig = THEME): AppManifest {
  const parsed = parseAppManifest({
    activeThemeId: 'base',
    infra: {
      environments: {
        local: {
          deployment: { compute: { provider: 'local' }, runtime: { provider: 'docker-compose' } },
        },
      },
      modules: {},
    },
    metadata: {
      category: 'developer_tools',
      name: 'App',
      slug: 'app',
      themeId: 'base',
      version: '1.0.0',
    },
    navigator: { routes: [], type: 'slot' },
    screens: {
      home: { id: 'home', name: 'Home', root: { children: NODES, id: 'root', type: 'View' } },
    },
    settings: { localization: { defaultLocale: 'en', locales: ['en'] } },
    themes: { base: theme },
  });
  if (!parsed.ok) throw new Error(parsed.message);
  return parsed.manifest;
}

/*** Return only the status of one literal property update. */
function update(nodeId: string, property: string, value: unknown) {
  return updateManifestUiNodeProperty(manifest(), { nodeId, property, value }).status;
}

describe('component color properties', () => {
  test('holds free paint, roles, hex and swatch references to the published color domain', () => {
    const accepted: readonly (readonly [string, string, unknown])[] = [
      ['card', 'bg', 'rgba(0, 0, 0, 0.5)'],
      ['card', 'bg', SWATCH],
      ['ring', 'color', 'success'],
      ['ring', 'trackColor', { color: 'secondary', step: 100 }],
      ['picker', 'primaryColor', '#ff8800'],
    ];
    const rejected: readonly (readonly [string, string, unknown])[] = [
      ['card', 'bg', { color: 'ink', step: 550 }],
      ['card', 'bg', { ...SWATCH, alpha: 2 }],
      ['card', 'bg', { color: 'missing', step: 500 }],
      ['card', 'bg', { color: 'quaternary', step: 500 }],
      ['card', 'bg', { ...SWATCH, extra: true }],
      ['card', 'bg', 12],
      ['ring', 'color', '#ff8800'],
      ['picker', 'primaryColor', 'red'],
      ['picker', 'primaryColor', SWATCH],
    ];

    for (const [nodeId, property, value] of accepted) {
      expect(update(nodeId, property, value)).toBe('updated');
    }
    for (const [nodeId, property, value] of rejected) {
      expect(update(nodeId, property, value)).toBe('rejected');
    }
  });

  test('edits nested item colors and keeps fields it cannot author', () => {
    const [item] = TIMELINE_ITEMS;

    expect(update('timeline', 'items', [{ ...item, status: SWATCH }])).toBe('updated');
    expect(update('timeline', 'items', [{ ...item, status: '#ff8800' }])).toBe('rejected');
    expect(update('timeline', 'items', [{ ...item, marker: 'media://other' }])).toBe('rejected');
    expect(update('timeline', 'items', [{ ...item, unknown: 'value' }])).toBe('rejected');
  });
});

const NODE: UiNode = { id: 'card', type: 'Card' };
const AUTHORING_INPUTS = {
  draft: {
    capability: 'host.draft.apply',
    properties: { bg: SWATCH },
    statePath: ['authoring', 'draft'],
  },
  screenId: 'home',
} as const;
const REGISTRY: ComponentDataBindingRegistry = {};

/*** Compose the authoring configuration of one theme with the selected card. */
function configure(theme: ThemeConfig, registry = REGISTRY) {
  return createAnkhAuthoringConfiguration({
    authoringInputs: AUTHORING_INPUTS,
    componentDataBindingRegistry: registry,
    componentRecipeName: 'Button',
    mutationCapabilities: {
      instancePropertyUpdate: 'templates.manifest.instance-property.update',
      theme: 'host.theme.apply',
    },
    mutationContext: { input: {} },
    statePaths: {
      componentDataBindingRegistry: ['authoring', 'bindings'],
      theme: ['authoring', 'theme'],
      uiNode: ['authoring', 'node'],
    },
    theme,
    uiNode: NODE,
  });
}

/*** Find every composed node of one type. */
function nodesOfType(value: unknown, type: string): readonly Record<string, unknown>[] {
  const children = Array.isArray(value) ? value : isRecord(value) ? Object.values(value) : [];
  return [
    ...(isRecord(value) && value.type === type ? [value] : []),
    ...children.flatMap((child) => nodesOfType(child, type)),
  ];
}

/*** Read the option values of the Select composed under an id suffix. */
function optionsOf(value: unknown, idSuffix: string): readonly unknown[] {
  const select = nodesOfType(value, 'Select').find(({ id }) => String(id).endsWith(idSuffix));
  const options = isRecord(select?.props) ? select.props.options : undefined;
  return Array.isArray(options) ? options.filter(isRecord).map((option) => option.value) : [];
}

const CONTROL_CASES: readonly (readonly [UiNode, string, unknown, string])[] = [
  [{ id: 'picker', type: 'ColorPicker' }, 'primaryColor', '#ff8800', 'ColorPicker'],
  [{ id: 'ring', type: 'ProgressRing' }, 'color', 'success', 'Select'],
  [{ id: 'card', type: 'Card' }, 'bg', 'rebeccapurple', 'TextInput'],
  [{ id: 'timeline', type: 'Timeline' }, 'items', TIMELINE_ITEMS, 'Select'],
];

/*** Compose the authoring configuration of one node with a single property draft. */
function configureDraft(node: UiNode, name: string, value: unknown) {
  return createAnkhAuthoringConfiguration({
    authoringInputs: {
      draft: { ...AUTHORING_INPUTS.draft, properties: { [name]: value } },
      screenId: 'home',
    },
    componentDataBindingRegistry: REGISTRY,
    mutationCapabilities: {
      instancePropertyUpdate: 'templates.manifest.instance-property.update',
    },
    mutationContext: { input: {} },
    statePaths: {
      componentDataBindingRegistry: ['authoring', 'bindings'],
      theme: ['authoring', 'theme'],
      uiNode: ['authoring', 'node'],
    },
    theme: THEME,
    uiNode: node,
  });
}

describe('color drafts', () => {
  const request = (value: number | string, field: string): AnkhAuthoringDraftMutationRequest => ({
    draftPath: ['authoring', 'draft', 'properties', 'bg'],
    kind: 'set',
    nodeId: 'card',
    path: [field],
    property: 'bg',
    screenId: 'home',
    value,
  });
  const apply = (value: number | string, field: string, theme?: ThemeConfig) =>
    applyAnkhAuthoringDraftMutation({
      authoringInputs: AUTHORING_INPUTS,
      componentDataBindingRegistry: REGISTRY,
      request: request(value, field),
      ...(theme ? { theme } : {}),
      uiNode: NODE,
    }).status;

  test('offers the swatches of the theme and validates drafts with the update contract', () => {
    expect(optionsOf(configure(THEME).screens, '-bg/color:control')).toContain('ink');
    expect(apply(700, 'step', THEME)).toBe('updated');
    expect(apply('neutral', 'color', THEME)).toBe('updated');
    expect(apply('missing', 'color', THEME)).toBe('rejected');
    expect(apply(2, 'alpha', THEME)).toBe('rejected');
    expect(apply(700, 'step')).toBe('rejected');
  });
});

describe('color draft controls', () => {
  test('composes a control for each published color shape', () => {
    for (const [node, name, value, control] of CONTROL_CASES) {
      const configuration = configureDraft(node, name, value);

      expect(configuration.authoringInputs).toContainEqual({
        availability: 'available',
        name,
        operation: 'instancePropertyUpdate',
      });
      expect([control, nodesOfType(configuration.screens.properties, control).length > 0]).toEqual([
        control,
        true,
      ]);
    }
  });

  test('never offers a literal for a bound color', () => {
    const configuration = configure(THEME, {
      card: {
        componentId: 'card',
        componentType: 'Card',
        props: { bg: { value: { kind: 'literal', value: 'red' } } },
      },
    });
    const bound = configuration.authoringInputs.find(({ name }) => name === 'bg');

    expect(bound?.availability).toBe('unavailable');
  });
});

describe('theme colors', () => {
  test('keeps a legacy theme without colors and lets it add them', () => {
    const configuration = configure(LEGACY);

    expect(configuration.dataBindings['ankh-theme-config/colors:add']).toBeDefined();
    expect(nodesOfType(configuration.screens['theme-colors'], 'ColorPicker')).toEqual([]);
  });

  test('edits definitions with the picker and offers each mode its own swatches', () => {
    const { screens } = configure({
      ...THEME,
      colors: {
        definitions: { ink: '#111111' },
        mapping: {
          dark: { roles: { action: { color: 'primary', step: 500 } }, strategy: 'manual' },
          light: { strategy: 'generated' },
        },
      },
      dark: { ...MODE, harmony: 'monochromatic' },
    });

    expect(nodesOfType(screens.theme, 'ColorPicker')).toHaveLength(1);
    expect(nodesOfType(screens['theme-colors'], 'ColorPicker')).toHaveLength(1);
    expect(optionsOf(screens.theme, 'roles/action/color:control')).toEqual([
      'primary',
      'neutral',
      'danger',
      'info',
      'success',
      'warning',
      'ink',
    ]);
  });

  test('applies manual role mappings with alpha through the theme mutation', () => {
    const mutate = (value: Record<string, unknown>) =>
      applyManifestThemeMutation(manifest(), {
        mutation: {
          kind: 'set',
          path: ['colors', 'mapping', 'light', 'roles', 'action'],
          value: value as never,
        },
        themeId: 'base',
      }).status;

    expect(mutate(SWATCH)).toBe('updated');
    expect(mutate({ color: 'missing', step: 500 })).toBe('rejected');
  });
});

describe('recipe swatch references', () => {
  const recipeTheme = (color: unknown) =>
    ({ ...THEME, recipes: { components: { Button: { color } } } }) as ThemeConfig;
  const mutate = (theme: ThemeConfig, path: readonly string[], value: unknown) =>
    applyManifestThemeMutation(manifest(theme), {
      mutation: {
        kind: 'set',
        path: ['recipes', 'components', 'Button', ...path],
        value: value as never,
      },
      themeId: 'base',
    }).status;

  test('keeps roles, accepts references and edits their members', () => {
    expect(mutate(THEME, ['color'], 'secondary')).toBe('updated');
    expect(mutate(THEME, ['color'], SWATCH)).toBe('updated');
    expect(mutate(THEME, ['color'], '#ff8800')).toBe('rejected');
    expect(mutate(recipeTheme(SWATCH), ['color', 'step'], 900)).toBe('updated');
    expect(mutate(recipeTheme(SWATCH), ['color', 'color'], 'missing')).toBe('rejected');
    expect(mutate(recipeTheme('primary'), ['variant', 'step'], 900)).toBe('rejected');
  });

  test('projects a persisted reference with its swatch options', () => {
    const { screens } = configure(recipeTheme(SWATCH));

    expect(optionsOf(screens['theme-component'], 'color/color:control')).toContain('ink');
  });
});
