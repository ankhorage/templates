import { expect, test } from 'bun:test';

import type { AppManifest, ComponentDataBinding } from '@ankhorage/contracts';
import { readOwnProperty } from '@ankhorage/utility/object';

import { resolveTemplate } from '../src';
import {
  collectMediaAssetUsages,
  createAnkhAuthoringConfiguration,
  removeMediaAsset,
  updateManifestUiNodeProperty,
} from '../src/authoring';

import { isBindingInvocation } from './fixtures/isBindingInvocation.js';

const literal = <TValue>(value: TValue) => ({ kind: 'literal', value }) as const;

const URL_SOURCE = 'https://example.com/photo.png';

function manifest(props: Record<string, unknown> = {}): AppManifest {
  const asset = (id: string, kind: 'audio' | 'image') => ({
    id,
    kind,
    name: id,
    source: { kind: 'url' as const, url: `https://example.com/${id}` },
  });
  return {
    ...resolveTemplate('games', 'grossmeister').createAppManifest(),
    media: { assets: { hero: asset('hero', 'image'), jingle: asset('jingle', 'audio') } },
    screens: {
      home: { id: 'home', name: 'Home', root: { id: 'photo', type: 'Image', props } },
    },
  };
}

const update = (source: AppManifest, value: unknown) =>
  updateManifestUiNodeProperty(source, { nodeId: 'photo', property: 'source', value });

const rootProps = (source: AppManifest) => source.screens.home?.root.props;

function configure(source: AppManifest, bound?: ComponentDataBinding) {
  const uiNode = source.screens.home?.root;
  if (!uiNode) throw new Error('missing root');
  return createAnkhAuthoringConfiguration({
    authoringInputs: { screenId: 'home' },
    componentDataBindingRegistry: bound ? { photo: bound } : {},
    mediaManifest: source,
    mutationCapabilities: {
      instancePropertyUpdate: 'templates.manifest.instance-property.update',
    },
    mutationContext: { input: {} },
    statePaths: {
      componentDataBindingRegistry: ['authoring', 'bindings'],
      theme: ['authoring', 'theme'],
      uiNode: ['authoring', 'node'],
    },
    theme: {
      dark: { harmony: 'monochromatic', primaryColor: '#312E81' },
      id: 'default',
      light: { harmony: 'monochromatic', primaryColor: '#4F46E5' },
      name: 'Default',
    },
    uiNode,
  });
}

const submitted = (authored: ReturnType<typeof configure>, id: string) => {
  const target = readOwnProperty<ComponentDataBinding>(
    authored.dataBindings,
    `ankh-input-property-photo-${id}`,
  )?.events?.press?.[0]?.target;
  return target !== undefined && isBindingInvocation(target) ? target.input : undefined;
};

test('assigns and removes a compatible media reference through the property update', () => {
  const assigned = update(manifest({ alt: 'Photo' }), { mediaId: 'hero' });
  if (assigned.status !== 'updated') throw new Error('expected assignment');
  expect(rootProps(assigned.manifest)).toEqual({ alt: 'Photo', source: { mediaId: 'hero' } });

  const removed = update(assigned.manifest, null);
  if (removed.status !== 'updated') throw new Error('expected removal');
  expect(rootProps(removed.manifest)).toEqual({ alt: 'Photo' });
});

test('rejects unknown or incompatible assets and keeps a URL source', () => {
  expect(update(manifest(), { mediaId: 'missing' }).status).toBe('rejected');
  expect(update(manifest(), { mediaId: 'jingle' }).status).toBe('rejected');
  expect(update(manifest({ source: URL_SOURCE }), null).status).toBe('rejected');
});

test('offers one direct action per compatible asset, also without a source', () => {
  const authored = configure(manifest());

  expect(submitted(authored, 'source-set-hero')).toEqual({
    nodeId: literal('photo'),
    property: literal('source'),
    screenId: literal('home'),
    value: literal({ mediaId: 'hero' }),
  });
  expect(submitted(authored, 'source-set-jingle')).toBeUndefined();
  expect(submitted(authored, 'source-remove')).toBeUndefined();
  expect(
    submitted(configure(manifest({ source: { mediaId: 'hero' } })), 'source-remove'),
  ).toMatchObject({ value: literal(null) });
});

test('offers no media action for a bound property', () => {
  const authored = configure(manifest(), {
    componentId: 'photo',
    componentType: 'Image',
    props: { source: { value: literal(URL_SOURCE) } },
  });

  expect(submitted(authored, 'source-set-hero')).toBeUndefined();
});

test('keeps an asset that only a data binding references', () => {
  const source: AppManifest = {
    ...manifest(),
    dataBindings: {
      photo: {
        componentId: 'photo',
        componentType: 'Image',
        props: { source: { value: literal({ mediaId: 'hero' }) } },
      },
    },
  };

  expect(collectMediaAssetUsages(source, 'hero')).toEqual([
    { kind: 'binding', componentId: 'photo', path: 'dataBindings.photo.props.source.value.value' },
  ]);
  expect(removeMediaAsset(source, 'hero')).toMatchObject({ ok: false, reason: 'in-use' });
});
