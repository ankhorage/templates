import { describe, expect, test } from 'bun:test';

import type { AppManifest, BindingInputMap, UiNode } from '@ankhorage/contracts';

import {
  createAnkhComponentPicker,
  type CreateAnkhComponentPickerInput,
  createComponentNode,
  createComponentPickerCatalog,
  insertManifestUiNode,
  resolveTemplate,
} from '../src/index.js';

import { isBindingInvocation } from './fixtures/isBindingInvocation.js';

const PLACEMENT = { index: 0, nodeId: 'new-node', parentId: 'root', screenId: 'home' } as const;

const INPUT: CreateAnkhComponentPickerInput = {
  mutation: {
    capability: 'templates.manifest.node.insert',
    input: { revisionId: { kind: 'literal', value: 'r1' } },
  },
  placement: PLACEMENT,
  search: { capability: 'studio.picker.search', value: '' },
};

function cards(node: UiNode): readonly UiNode[] {
  return node.children?.find(({ type }) => type === 'Grid')?.children ?? [];
}

function submittedInput(input: CreateAnkhComponentPickerInput, type: string): BindingInputMap {
  const binding = createAnkhComponentPicker(input).bindings[`ankh-component-picker-item-${type}`];
  const target = binding?.events?.press?.[0]?.target;
  return target !== undefined && isBindingInvocation(target) ? (target.input ?? {}) : {};
}

function literalValues(input: BindingInputMap): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(input).map(([key, expression]) => [
      key,
      'kind' in expression && expression.kind === 'literal' ? expression.value : undefined,
    ]),
  );
}

describe('component picker', () => {
  test('presents every published catalog entry in catalog order', () => {
    const picker = createAnkhComponentPicker(INPUT);
    expect(picker.availability).toBe('available');
    expect(cards(picker.node).map(({ props }) => props?.title)).toEqual(
      createComponentPickerCatalog().map(({ label }) => label),
    );
  });

  test('filters by the host query ignoring case and surrounding whitespace', () => {
    const picker = createAnkhComponentPicker({
      ...INPUT,
      search: { ...INPUT.search, value: '  TEXT INPUT ' },
    });
    expect(cards(picker.node).map(({ props }) => props?.title)).toContain('Text input');
    expect(cards(picker.node).length).toBeLessThan(createComponentPickerCatalog().length);
  });

  test('states that nothing matches while keeping the search control', () => {
    const picker = createAnkhComponentPicker({
      ...INPUT,
      search: { ...INPUT.search, value: 'no-such-component' },
    });
    expect(picker.node.children?.map(({ type }) => type)).toEqual(['SearchInput', 'EmptyState']);
  });

  test('writes the next query through the host search capability', () => {
    const { bindings } = createAnkhComponentPicker(INPUT);
    expect(bindings['ankh-component-picker-search']?.events?.valueChange?.[0]?.target).toEqual({
      capability: 'studio.picker.search',
      input: { value: { capability: 'searchInput.valueChange', path: 'payload.value' } },
    });
  });
});

describe('component picker insertion', () => {
  test('submits the blueprint node at the supplied slot with the request context', () => {
    const created = createComponentNode({ id: 'new-node', type: 'Button' });
    if (!created.ok) throw new Error(created.reason);
    const placement = { ...PLACEMENT, index: 2, slot: 'actions' };
    expect(literalValues(submittedInput({ ...INPUT, placement }, 'Button'))).toEqual({
      index: 2,
      node: created.node,
      parentId: 'root',
      revisionId: 'r1',
      screenId: 'home',
      slot: 'actions',
    });
  });

  test('submits an input the published insertion accepts', () => {
    const manifest: AppManifest = {
      ...resolveTemplate('games', 'grossmeister').createAppManifest(),
      screens: { home: { id: 'home', name: 'Home', root: { id: 'root', type: 'Screen' } } },
    };
    const { revisionId: _context, ...insertion } = literalValues(submittedInput(INPUT, 'Button'));
    const result = insertManifestUiNode(manifest, insertion as never);
    expect(result.status).toBe('updated');
  });

  test.each([
    ['mutation authority', { ...INPUT, mutation: undefined }],
    ['a destination', { ...INPUT, placement: undefined }],
    ['a valid identity', { ...INPUT, placement: { ...PLACEMENT, nodeId: ' ' } }],
  ])('is unavailable without %s', (_name, input) => {
    const picker = createAnkhComponentPicker(input as CreateAnkhComponentPickerInput);
    expect(picker.availability).toBe('unavailable');
    expect(picker.bindings).toEqual({});
    expect(picker.node.type).toBe('EmptyState');
  });
});
