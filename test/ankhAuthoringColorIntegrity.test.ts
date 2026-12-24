import { describe, expect, test } from 'bun:test';

import {
  type AppManifest,
  parseAppManifest,
  type ThemeConfig,
  type UiNode,
} from '@ankhorage/contracts';
import { applyMutation } from '@ankhorage/structure';
import { readOwnProperty } from '@ankhorage/utility/object';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';
import type { ZoraComponentMeta, ZoraComponentPropSchema } from '@ankhorage/zora/metadata';
import { projectStructure } from '@ankhorage/zora/structure-projection';

import {
  applyAnkhAuthoringDraftMutation,
  applyManifestThemeMutation,
  insertManifestUiNode,
  moveManifestUiNode,
  updateManifestUiNodeProperty,
} from '../src/authoring';
import { createPropertyContract } from '../src/authoring/createPropertyContract';
import { listComponentRecipeDescriptors } from '../src/authoring/listComponentRecipeDescriptors';
import { resolveContractReference } from '../src/authoring/resolveContractReference';
import { toStructureValue } from '../src/authoring/toStructureValue';

const MODE = { harmony: 'analogous', primaryColor: '#3366ff' } as const;
const LEGACY: ThemeConfig = { dark: MODE, id: 'base', light: MODE, name: 'Base' };
const THEME: ThemeConfig = {
  ...LEGACY,
  colors: {
    definitions: { ink: '#111111', unused: '#222222' },
    mapping: { dark: { strategy: 'generated' }, light: { strategy: 'generated' } },
  },
};
const INK = { color: 'ink', step: 500 } as const;

/*** Build a manifest with two themes and one screen holding the given nodes. */
function manifest(
  nodes: readonly UiNode[],
  themes: Record<string, ThemeConfig> = { base: THEME },
): AppManifest {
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
      home: { id: 'home', name: 'Home', root: { children: nodes, id: 'root', type: 'View' } },
    },
    settings: { localization: { defaultLocale: 'en', locales: ['en'] } },
    themes,
  });
  if (!parsed.ok) throw new Error(parsed.message);
  return parsed.manifest;
}

/*** Build one card with the given background. */
function card(bg: unknown, id = 'card'): UiNode {
  return { id, props: { bg }, type: 'Card' };
}

/*** Read the contract of one published property and the choices it offers at its root. */
function contractOf(type: string, property: string, swatchIds: readonly string[]) {
  const schema = readOwnProperty<ZoraComponentPropSchema>(
    readOwnProperty<ZoraComponentMeta>(ZORA_COMPONENT_META, type)?.props ?? {},
    property,
  );
  if (!schema) throw new Error('Unknown property.');
  const contract = createPropertyContract(schema, swatchIds);
  if (!contract) throw new Error('No contract.');
  return { choices: contract.presentation['']?.choices ?? [], contract };
}

describe('color forms', () => {
  test('offers only the forms the color domain allows, each with an accepted initial value', () => {
    const cases = [
      ['Card', 'bg', ['Paint', 'Swatch']],
      ['ProgressRing', 'color', ['Role', 'Swatch']],
      ['ColorPicker', 'primaryColor', []],
    ] as const;
    for (const [type, property, labels] of cases) {
      const { choices, contract } = contractOf(type, property, ['neutral', 'ink']);
      expect(choices.map(({ label }) => label)).toEqual([...labels]);
      for (const { initialValue } of choices) {
        expect(contract.accepts(initialValue, undefined)).toBe(true);
        expect(
          applyMutation(
            contract.structure,
            'previous',
            { kind: 'set', path: [], value: initialValue },
            { resolveReference: resolveContractReference },
          ).ok,
        ).toBe(true);
      }
    }
  });

  test('composes the form selector without diagnostics and none when read-only', () => {
    for (const [type, property] of [
      ['Card', 'bg'],
      ['ProgressRing', 'color'],
    ] as const) {
      const { contract } = contractOf(type, property, ['neutral', 'ink']);
      for (const value of [INK, contract.presentation['']?.initialValue]) {
        const project = (mode: 'edit' | 'read') =>
          projectStructure({
            idPrefix: 'color',
            mode,
            ...(mode === 'edit' ? { mutationCapability: 'host.draft.apply' } : {}),
            presentation: contract.presentation,
            resolveReference: resolveContractReference,
            statePath: ['draft'],
            structure: contract.structure,
            value: toStructureValue(value),
          });
        const edit = project('edit');
        const read = project('read');

        expect(edit.diagnostics).toEqual([]);
        expect(JSON.stringify(edit)).toContain('color:variant:control');
        expect(JSON.stringify(read)).not.toContain('variant:control');
      }
    }
  });
});

describe('color form drafts', () => {
  test('switches a draft between paint and swatch and keeps step and alpha editable', () => {
    const apply = (current: unknown, path: readonly string[], value: unknown) =>
      applyAnkhAuthoringDraftMutation({
        authoringInputs: {
          draft: {
            capability: 'host.draft.apply',
            properties: { bg: current },
            statePath: ['draft'],
          },
          screenId: 'home',
        },
        componentDataBindingRegistry: {},
        request: {
          draftPath: ['draft', 'properties', 'bg'],
          kind: 'set',
          nodeId: 'card',
          path,
          property: 'bg',
          screenId: 'home',
          value: value as never,
        },
        theme: THEME,
        uiNode: card('red'),
      });

    expect(apply('red', [], INK)).toEqual({ status: 'updated', value: INK });
    expect(apply(INK, [], '#000000')).toEqual({ status: 'updated', value: '#000000' });
    for (const alpha of [0, 0.35, 1]) {
      expect(apply(INK, ['alpha'], alpha)).toEqual({ status: 'updated', value: { ...INK, alpha } });
    }
    expect(apply(INK, ['step'], 900)).toEqual({ status: 'updated', value: { ...INK, step: 900 } });
  });

  test('adds the forms to recipe color fields without losing their field hints', () => {
    const button = listComponentRecipeDescriptors(THEME).find(
      ({ recipeName }) => recipeName === 'Button',
    );
    const hint = button?.presentation.color;

    expect(hint?.label).toBe('Color');
    expect(hint?.choices?.map(({ label }) => label)).toEqual(['Role', 'Swatch']);
    expect(button?.presentation['color/alpha']).toBeDefined();
  });
});

/*** Apply one theme mutation to the base theme. */
const mutateTheme = (
  source: AppManifest,
  kind: 'rename-key' | 'set' | 'unset',
  path: readonly string[],
  extra: Record<string, unknown> = {},
) =>
  applyManifestThemeMutation(source, {
    mutation: { kind, path, ...extra } as never,
    themeId: 'base',
  });
/*** Read the diagnostic codes of a mutation result. */
const rejection = (result: { readonly diagnostics: readonly { readonly code: string }[] }) =>
  result.diagnostics.map(({ code }) => code);

describe('color reference integrity', () => {
  test('refuses to remove or rename a used definition and leaves the manifest unchanged', () => {
    const source = manifest([card(INK)]);
    const before = structuredClone(source);
    const path = ['colors', 'definitions', 'ink'];

    expect(rejection(mutateTheme(source, 'unset', path))).toEqual(['invalid-color-reference']);
    expect(
      rejection(
        mutateTheme(source, 'rename-key', ['colors', 'definitions'], {
          fromKey: 'ink',
          toKey: 'graphite',
        }),
      ),
    ).toEqual(['invalid-color-reference']);
    expect(mutateTheme(source, 'unset', ['colors', 'definitions', 'unused']).status).toBe(
      'updated',
    );
    expect(source).toEqual(before);
  });

  test('refuses a harmony change that leaves a role unresolved in a mode the node renders', () => {
    const tertiary = card({ color: 'secondary', step: 500 });
    const harmony = ['dark', 'harmony'];
    const value = { value: 'monochromatic' };

    expect(rejection(mutateTheme(manifest([tertiary]), 'set', harmony, value))).toEqual([
      'invalid-color-reference',
    ]);
    const light = { ...tertiary, props: { ...tertiary.props, mode: 'light' } };
    expect(mutateTheme(manifest([light]), 'set', harmony, value).status).toBe('updated');
  });
});

describe('color reference repair and scope', () => {
  test('keeps editing possible beside a reference that was already invalid', () => {
    const source = manifest([card({ color: 'gone', step: 500 }), card('red', 'other')]);

    expect(mutateTheme(source, 'unset', ['colors', 'definitions', 'unused']).status).toBe(
      'updated',
    );
    expect(
      updateManifestUiNodeProperty(source, { nodeId: 'other', property: 'bg', value: INK }).status,
    ).toBe('updated');
    expect(
      updateManifestUiNodeProperty(source, { nodeId: 'card', property: 'bg', value: 'red' }).status,
    ).toBe('updated');
  });

  test('validates property writes and placements in the scoped theme', () => {
    const scoped: ThemeConfig = { ...LEGACY, id: 'scoped', name: 'Scoped' };
    const themes = { base: THEME, scoped };
    const scope: UiNode = { children: [], id: 'scope', props: { themeId: 'scoped' }, type: 'View' };
    const source = manifest([{ ...scope, children: [card('red')] }, card(INK, 'free')], themes);
    const write = updateManifestUiNodeProperty(source, {
      nodeId: 'card',
      property: 'bg',
      value: INK,
    });

    expect(rejection(write)).toEqual(['invalid-color-reference']);
    expect(
      rejection(moveManifestUiNode(source, { index: 0, nodeId: 'free', parentId: 'scope' })),
    ).toEqual(['invalid-color-reference']);
    expect(
      rejection(
        insertManifestUiNode(source, { index: 0, node: card(INK, 'new'), parentId: 'scope' }),
      ),
    ).toEqual(['invalid-color-reference']);
  });
});
