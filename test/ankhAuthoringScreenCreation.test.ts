import { expect, test } from 'bun:test';

import type { UiNode } from '@ankhorage/contracts';

import { resolveTemplate } from '../src';
import {
  applyAnkhScreenDraftMutation,
  createAnkhAuthoringConfiguration,
  createScreen,
} from '../src/authoring';

const theme = {
  dark: { harmony: 'monochromatic' as const, primaryColor: '#312E81' },
  id: 'default',
  light: { harmony: 'monochromatic' as const, primaryColor: '#4F46E5' },
  name: 'Default',
};

const screenDraft = {
  capability: 'host.screen.draft' as const,
  statePath: ['authoring', 'screenDraft'],
  value: { id: 'settings', name: 'Settings', rootNodeId: 'settings-root' },
};

const authority = {
  mutationCapabilities: { screenCreate: 'templates.manifest.screen.create' as const },
  mutationContext: { input: { projectId: { kind: 'literal' as const, value: 'p1' } } },
};

const screenRegistry = {
  home: { id: 'home', name: 'Home', root: { id: 'home-root', props: {}, type: 'View' } },
};

const configure = (extra: object) =>
  createAnkhAuthoringConfiguration({
    screenRegistry,
    statePaths: { screenRegistry: ['authoring', 'screens'], theme: ['authoring', 'theme'] },
    theme,
    ...extra,
  });

test('composes generic draft controls and the exact creation request', () => {
  const authored = configure({ ...authority, screenDraft });
  const baseline = configure({});
  const textInputs = (node: UiNode | undefined) =>
    flatten(node).filter(({ type }) => type === 'TextInput').length;
  const boundPaths = JSON.stringify(authored.dataBindings);

  expect(textInputs(authored.screens.screens) - textInputs(baseline.screens.screens)).toBe(3);
  for (const name of ['id', 'name', 'rootNodeId']) {
    expect(boundPaths).toContain(JSON.stringify(['authoring', 'screenDraft', name]));
  }
  expect(authored.dataBindings['ankh-screen-create']?.events?.press).toEqual([
    {
      target: {
        capability: 'templates.manifest.screen.create',
        input: {
          id: draftField('id'),
          name: draftField('name'),
          projectId: { kind: 'literal', value: 'p1' },
          rootNodeId: draftField('rootNodeId'),
        },
      },
    },
  ]);
  expect(authored.authoringInputs).toEqual([
    { availability: 'available', operation: 'screenCreate' },
  ]);
  expect(authored.manifestMutationCapabilities).toEqual(['templates.manifest.screen.create']);
});

test('keeps the registry presentation unchanged and read-only without authority', () => {
  const baseline = configure({});

  for (const partial of [
    {},
    { mutationCapabilities: authority.mutationCapabilities },
    { mutationContext: authority.mutationContext },
  ]) {
    const authored = configure({ ...partial, screenDraft });

    expect(authored.screens.screens).toEqual(baseline.screens.screens);
    expect(authored.dataBindings).toEqual(baseline.dataBindings);
    expect(authored.authoringInputs.map(({ availability }) => availability)).toEqual([
      'unavailable',
    ]);
  }
});

test('reports a missing screen draft or registry instead of rendering controls', () => {
  const withoutDraft = configure(authority);
  const withoutRegistry = createAnkhAuthoringConfiguration({
    ...authority,
    screenDraft,
    statePaths: { theme: ['authoring', 'theme'] },
    theme,
  });

  expect(withoutDraft.dataBindings['ankh-screen-create']).toBeUndefined();
  expect(withoutDraft.authoringInputs[0]?.reason).toBe('The host has not supplied a screen draft.');
  expect(withoutRegistry.screens.screens).toBeUndefined();
  expect(withoutRegistry.authoringInputs[0]?.availability).toBe('unavailable');
});

test('applies draft mutations only to the supplied screen draft', () => {
  const request = {
    draftPath: screenDraft.statePath,
    kind: 'set' as const,
    path: ['name'],
    value: 'Preferences',
  };

  expect(applyAnkhScreenDraftMutation({ draft: screenDraft, request })).toEqual({
    status: 'updated',
    value: { ...screenDraft.value, name: 'Preferences' },
  });
  expect(
    applyAnkhScreenDraftMutation({
      draft: screenDraft,
      request: { ...request, draftPath: ['authoring', 'other'] },
    }),
  ).toEqual({
    reason: 'The request does not address the supplied screen draft.',
    status: 'rejected',
  });
  expect(
    applyAnkhScreenDraftMutation({ draft: screenDraft, request: { ...request, path: ['route'] } })
      .status,
  ).toBe('rejected');
});

test('creates the requested screen without overwriting or touching navigation', () => {
  const manifest = resolveTemplate('games', 'grossmeister').createAppManifest();
  const result = createScreen(manifest, screenDraft.value);

  if (!result.ok) throw new Error(result.reason);
  expect(result.manifest.screens.settings?.root.id).toBe('settings-root');
  expect(result.manifest.navigator).toBe(manifest.navigator);
  expect(createScreen(result.manifest, screenDraft.value)).toEqual({
    ok: false,
    reason: 'existing-screen-id',
  });
});

function flatten(node: UiNode | undefined): readonly UiNode[] {
  return node ? [node, ...(node.children ?? []).flatMap(flatten)] : [];
}

function draftField(name: string) {
  const path = { kind: 'literal' as const, value: ['authoring', 'screenDraft', name] };
  return { kind: 'state' as const, path };
}
