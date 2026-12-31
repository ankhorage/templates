import { expect, test } from 'bun:test';

import { resolveTemplate } from '../src/index.js';

const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();

test('Acquisition guards the whole workspace and leaves only sign-in public', () => {
  expect(manifest.navigator.routes.map(({ name, guards }) => ({ name, guards }))).toEqual([
    { name: 'sign-in', guards: undefined },
    { name: '(workspace)', guards: ['authenticated'] },
  ]);
  expect(JSON.stringify(manifest.navigator)).not.toContain('sign-up');
});

test('Acquisition signs out through the Auth capability on both workspace screens', () => {
  for (const [screenId, componentId] of [
    ['acquisition', 'acquisition-sign-out'],
    ['acquisition-list', 'acquisition-list-sign-out'],
  ] as const) {
    const screen = new Map(Object.entries(manifest.screens)).get(screenId);
    const appBar = screen?.root.children?.[0];

    expect(appBar?.slots?.actions?.map(({ id }) => id)).toEqual(
      screenId === 'acquisition' ? ['company-filters', componentId] : [componentId],
    );
    const binding = new Map(Object.entries(manifest.dataBindings ?? {})).get(componentId);
    expect(binding?.events?.press).toMatchObject([
      { target: { capability: 'auth.signOut' } },
      {
        target: {
          capability: 'navigator.navigate',
          input: { route: { kind: 'literal', value: '/sign-in' } },
        },
        when: { source: { capability: 'auth.signOut' }, operator: 'exists' },
      },
    ]);
  }
});
