import { expect, test } from 'bun:test';

import {
  createRuntimeEventOperationBindingContext,
  createRuntimeEventOperationLifecycle,
  IDLE_RUNTIME_EVENT_OPERATION_STATE,
  resolveRuntimeBindingExpression,
  type RuntimeEventOperationState,
} from '@ankhorage/runtime';

import { resolveTemplate } from '../src';
import {
  applyAnkhMediaDraftMutation,
  createAnkhAuthoringConfiguration,
  registerUrlMediaAsset,
  removeMediaAsset,
} from '../src/authoring';

const theme = {
  dark: { harmony: 'monochromatic' as const, primaryColor: '#312E81' },
  id: 'default',
  light: { harmony: 'monochromatic' as const, primaryColor: '#4F46E5' },
  name: 'Default',
};

const mediaDraft = {
  capability: 'host.media.draft' as const,
  statePath: ['authoring', 'mediaDraft'],
  value: { kind: 'image' as const, name: 'Hero', url: 'https://example.com/new.png' },
};

const authority = {
  mutationCapabilities: {
    mediaRemove: 'templates.manifest.media.remove' as const,
    mediaUrlRegister: 'templates.manifest.media.url.register' as const,
  },
  mutationContext: { input: { projectId: { kind: 'literal' as const, value: 'p1' } } },
};

test('composes generic controls and exact operation requests under supplied authority', () => {
  const authored = configure({ ...authority, mediaDraft });
  const types = new Set(nodeTypes(authored.screens.media));

  expect(types.has('TextInput')).toBe(true);
  expect(types.has('Select')).toBe(true);
  expect(authored.dataBindings['ankh-media-register']?.events?.press).toEqual([
    {
      target: {
        capability: 'templates.manifest.media.url.register',
        input: {
          kind: draftField('kind'),
          name: draftField('name'),
          projectId: { kind: 'literal', value: 'p1' },
          url: draftField('url'),
        },
      },
    },
  ]);
  expect(authored.dataBindings['ankh-media-remove-brand']?.events?.press).toEqual([
    {
      target: {
        capability: 'templates.manifest.media.remove',
        input: {
          mediaId: { kind: 'literal', value: 'brand' },
          projectId: { kind: 'literal', value: 'p1' },
        },
      },
    },
  ]);
  expect(authored.dataBindings['ankh-media-remove-hero']).toBeUndefined();
  expect(authored.manifestMutationCapabilities).toEqual([
    'templates.manifest.media.url.register',
    'templates.manifest.media.remove',
  ]);
});

test('shows only Runtime failure messages above the media pool controls', async () => {
  const authored = configure({ ...authority, mediaDraft });
  const nodes = authored.screens.media?.children ?? [];
  const text = authored.dataBindings['ankh-media-feedback']?.props?.text?.value;
  if (text === undefined) throw new Error('Media feedback is not bound.');

  expect(nodes[3]).toEqual({ id: 'ankh-media-feedback', type: 'Text' });

  let state: RuntimeEventOperationState = IDLE_RUNTIME_EVENT_OPERATION_STATE;
  const lifecycle = createRuntimeEventOperationLifecycle((next) => {
    state = next;
  });
  const shown = () =>
    resolveRuntimeBindingExpression(text, {
      context: createRuntimeEventOperationBindingContext(undefined, state),
    });
  const start = () => {
    const invocation = lifecycle.start({ capability: 'storage.upload', nodeId: 'import' });
    if (invocation === undefined) throw new Error('The operation did not start.');
    return invocation;
  };

  expect(await shown()).toBe('');
  lifecycle.fail(start(), 'The operation could not be completed. Please try again.');
  expect(await shown()).toBe('The operation could not be completed. Please try again.');
  // A cancelled picker is an `ok` host result, which Runtime settles as success.
  lifecycle.succeed(start());
  expect(await shown()).toBe('');
});

test('keeps the media pool read-only without authority or context', () => {
  for (const partial of [
    {},
    { mutationCapabilities: authority.mutationCapabilities },
    { mutationContext: authority.mutationContext },
  ]) {
    const authored = configure({ ...partial, mediaDraft });
    const types = nodeTypes(authored.screens.media);

    expect(types).not.toContain('Button');
    expect(types).not.toContain('TextInput');
    expect(authored.dataBindings['ankh-media-feedback']).toBeUndefined();
    expect(
      authored.authoringInputs.map(({ operation, availability }) => [operation, availability]),
    ).toEqual([
      ['mediaUrlRegister', 'unavailable'],
      ['mediaImport', 'unavailable'],
      ['mediaReplace', 'unavailable'],
      ['mediaRemove', 'unavailable'],
    ]);
  }
});

test('offers device import and stored-asset replacement through supplied host capabilities', () => {
  const authored = configure({
    ...authority,
    mutationCapabilities: {
      ...authority.mutationCapabilities,
      mediaImport: 'host.media.import',
      mediaReplace: 'host.media.replace',
    },
  });
  const context = authority.mutationContext.input;

  expect(authored.dataBindings['ankh-media-import']?.events?.press).toEqual([
    { target: { capability: 'host.media.import', input: context } },
  ]);
  expect(authored.dataBindings['ankh-media-replace-brand']?.events?.press).toEqual([
    {
      target: {
        capability: 'host.media.replace',
        input: {
          ...context,
          kind: { kind: 'literal', value: 'image' },
          mediaId: { kind: 'literal', value: 'brand' },
          name: { kind: 'literal', value: 'Brand mark' },
        },
      },
    },
  ]);
  expect(authored.dataBindings['ankh-media-replace-hero']).toBeUndefined();
  expect(authored.manifestMutationCapabilities).toEqual([
    'templates.manifest.media.url.register',
    'templates.manifest.media.remove',
    'host.media.import',
    'host.media.replace',
  ]);
  expect(authored.ownerGaps.some(({ routeIds }) => routeIds.includes('media'))).toBe(false);
});

test('registers a normalized URL under a new identity without replacing existing media', () => {
  const manifest = mediaManifest();
  const result = registerUrlMediaAsset(manifest, mediaDraft.value);

  if (!result.ok) throw new Error('Registration was rejected.');
  expect(result.asset.id).toBe('hero-2');
  expect(result.manifest.media?.assets.hero).toEqual(manifest.media.assets.hero);
  expect(result.manifest.media?.assets.brand).toEqual(manifest.media.assets.brand);
  expect(
    registerUrlMediaAsset(manifest, { ...mediaDraft.value, url: 'https://user:pw@example.com/a' }),
  ).toEqual({ error: 'invalid-url', ok: false });
});

test('rejects removing referenced media', () => {
  expect(removeMediaAsset(mediaManifest(), 'hero')).toMatchObject({ ok: false, reason: 'in-use' });
});

test('applies draft mutations only to the supplied media draft', () => {
  const request = {
    draftPath: mediaDraft.statePath,
    kind: 'set' as const,
    path: ['name'],
    value: 'Cover',
  };

  expect(applyAnkhMediaDraftMutation({ draft: mediaDraft, request })).toEqual({
    status: 'updated',
    value: { ...mediaDraft.value, name: 'Cover' },
  });
  expect(
    applyAnkhMediaDraftMutation({
      draft: mediaDraft,
      request: { ...request, draftPath: ['elsewhere'] },
    }).status,
  ).toBe('rejected');
});

function configure(
  input: Omit<Parameters<typeof createAnkhAuthoringConfiguration>[0], 'statePaths' | 'theme'>,
) {
  return createAnkhAuthoringConfiguration({
    ...input,
    mediaManifest: mediaManifest(),
    statePaths: { theme: ['authoring', 'theme'] },
    theme,
  });
}

function draftField(name: string) {
  return {
    kind: 'state' as const,
    path: { kind: 'literal' as const, value: [...mediaDraft.statePath, name] },
  };
}

function nodeTypes(node: undefined | { type: string; children?: readonly unknown[] }): string[] {
  if (!node) return [];
  const children = (node.children ?? []) as readonly { type: string }[];
  return [node.type, ...children.flatMap((child) => nodeTypes(child))];
}

function mediaManifest() {
  const base = resolveTemplate('games', 'grossmeister').createAppManifest();
  return {
    ...base,
    media: {
      assets: {
        brand: {
          id: 'brand',
          kind: 'image' as const,
          name: 'Brand mark',
          source: { bucket: 'brand-assets', kind: 'storage' as const, path: 'brand.png' },
        },
        hero: {
          id: 'hero',
          kind: 'image' as const,
          name: 'Hero',
          source: { kind: 'url' as const, url: 'https://example.com/hero.png' },
        },
      },
    },
    screens: {
      ...base.screens,
      home: {
        id: 'home',
        name: 'Home',
        root: {
          children: [{ id: 'home-hero', props: { source: { mediaId: 'hero' } }, type: 'Image' }],
          id: 'home-root',
          type: 'Screen',
        },
      },
    },
  };
}
