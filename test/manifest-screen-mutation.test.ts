import { expect, test } from 'bun:test';

import {
  type AppManifest,
  type BindingExpression,
  parseAppManifest,
  type ScreenSpec,
} from '@ankhorage/contracts';

import {
  createAnkhAuthoringConfiguration,
  createManifestScreenMutationInput,
} from '../src/authoring';
import { applyManifestScreenMutation, resolveTemplate } from '../src/index.js';
import type { AnkhAuthoringScreenMutationRequest } from '../src/types/manifest-authoring.js';

import { ordinaryInvocation } from './fixtures/ordinaryInvocation.js';

const METADATA = 'host.screen.metadata';
const REQUIREMENTS = 'host.screen.requirements';
const CONTEXT = {
  input: {
    projectId: { kind: 'literal', value: 'project-1' },
    screenId: { kind: 'literal', value: 'host-override' },
  },
} as const;
const AUTHORITY = {
  mutationCapabilities: { screenMetadata: METADATA, screenRequirements: REQUIREMENTS },
  mutationContext: CONTEXT,
} as const;

const screen: ScreenSpec = {
  id: 'detail',
  name: 'Detail',
  title: 'Old title',
  root: { id: 'detail-root', type: 'Screen', children: [{ id: 'copy', type: 'Text' }] },
  statusBar: {},
};

function manifest(overrides: Partial<ScreenSpec> = {}): AppManifest {
  const base = resolveTemplate('food_drink', 'nutriflow').createAppManifest();
  return { ...base, screens: { ...base.screens, detail: { ...screen, ...overrides } } };
}

function configure(
  options: Partial<Parameters<typeof createAnkhAuthoringConfiguration>[0]> = AUTHORITY,
) {
  const [theme] = Object.values(manifest().themes);
  if (theme === undefined) throw new Error('Fixture theme is missing.');
  return createAnkhAuthoringConfiguration({
    screenMetadata: { id: 'detail', name: 'Detail', title: 'Old title' },
    screenRequirements: {},
    statePaths: {
      screenMetadata: ['authoring', 'metadata'],
      screenRequirements: ['authoring', 'requirements'],
      theme: ['authoring', 'theme'],
    },
    theme,
    ...options,
  });
}

function screenEvents(authored: ReturnType<typeof configure>) {
  return Object.entries(authored.dataBindings).flatMap(([componentId, binding]) =>
    Object.values(binding.events ?? {})
      .flat()
      .filter(({ target }) =>
        [METADATA, REQUIREMENTS].includes(ordinaryInvocation(target)?.capability ?? ''),
      )
      .map((event) => ({ componentId, ...event })),
  );
}

/*** Resolve the literal expressions of an emitted request; control payloads become the given value. */
function resolve(expression: BindingExpression, payload: unknown): unknown {
  if ('capability' in expression) return payload;
  if (expression.kind === 'literal') return expression.value;
  if (expression.kind === 'array') return expression.items.map((item) => resolve(item, payload));
  if (expression.kind === 'transform') return resolve(expression.value, payload);
  throw new Error(`Unexpected expression kind "${expression.kind}".`);
}

/*** Resolve the first request of one control and map it through the public boundary. */
function mutationInput(componentId: string, payload: unknown) {
  const event = screenEvents(configure()).find((entry) => entry.componentId === componentId);
  if (event === undefined) throw new Error(`No mutation event for "${componentId}".`);
  const request = Object.fromEntries(
    Object.entries(ordinaryInvocation(event.target)?.input ?? {}).map(([key, value]) => [
      key,
      resolve(value, payload),
    ]),
  );
  expect(request.projectId).toBe('project-1');
  return createManifestScreenMutationInput(
    request as unknown as AnkhAuthoringScreenMutationRequest,
  );
}

test('applies an emitted metadata request without changing anything else', () => {
  const authored = manifest({ requires: { permissions: { camera: true } } });
  const input = mutationInput('ankh-screen-metadata/name:control', 'Renamed');

  expect(input).toEqual({
    screenId: 'detail',
    mutation: { kind: 'set', path: ['name'], value: 'Renamed' },
  });
  const result = applyManifestScreenMutation(authored, input);

  expect(result.status).toBe('updated');
  if (result.status !== 'updated') return;
  expect(result.manifest).toEqual({
    ...authored,
    screens: {
      ...authored.screens,
      detail: { ...screen, name: 'Renamed', requires: { permissions: { camera: true } } },
    },
  });
  expect(authored.screens.detail?.name).toBe('Detail');
  expect(parseAppManifest(result.manifest).ok).toBe(true);
});

test('adds the first permission of a screen and removes its last one', () => {
  const authored = manifest();
  const input = mutationInput('ankh-screen-requirements/permissions/camera:control', true);

  expect(input).toEqual({
    screenId: 'detail',
    mutation: { kind: 'set', path: ['requires', 'permissions', 'camera'], value: true },
  });
  const added = applyManifestScreenMutation(authored, input);
  if (added.status !== 'updated') throw new Error('Expected the permission to be added.');
  expect(added.manifest.screens.detail).toEqual({
    ...screen,
    requires: { permissions: { camera: true } },
  });

  const removed = applyManifestScreenMutation(added.manifest, {
    screenId: 'detail',
    mutation: { kind: 'unset', path: ['requires', 'permissions', 'camera'] },
  });
  if (removed.status !== 'updated') throw new Error('Expected the permission to be removed.');
  expect(removed.manifest.screens.detail).toEqual(screen);
});

test('removes an optional metadata field', () => {
  const result = applyManifestScreenMutation(manifest(), {
    screenId: 'detail',
    mutation: { kind: 'unset', path: ['title'] },
  });

  if (result.status !== 'updated') throw new Error('Expected the title to be removed.');
  expect(Object.hasOwn(result.manifest.screens.detail ?? {}, 'title')).toBe(false);
});

test.each([
  ['missing', { kind: 'set', path: ['name'], value: 'X' }, 'missing-screen'],
  ['toString', { kind: 'set', path: ['name'], value: 'X' }, 'missing-screen'],
  ['detail', { kind: 'set', path: ['id'], value: 'other' }, 'identity-changing-mutation'],
  ['detail', { kind: 'unset', path: ['root'] }, 'out-of-scope-mutation'],
  ['detail', { kind: 'set', path: [], value: {} }, 'out-of-scope-mutation'],
  ['detail', { kind: 'unset', path: ['requires'] }, 'out-of-scope-mutation'],
  ['detail', { kind: 'unset', path: ['name'] }, 'structure-mutation-rejected'],
  [
    'detail',
    { kind: 'set', path: ['requires', 'permissions', 'unknown'], value: true },
    'structure-mutation-rejected',
  ],
  ['detail', { kind: 'set', path: ['name'] }, 'invalid-mutation'],
] as const)('rejects a mutation of screen "%s" %o', (screenId, mutation, code) => {
  const result = applyManifestScreenMutation(manifest(), {
    screenId,
    mutation: mutation as Parameters<typeof applyManifestScreenMutation>[1]['mutation'],
  });

  expect(result).toMatchObject({ status: 'rejected', diagnostics: [{ code }] });
});

test('clears one requirement family and keeps the other', () => {
  const authored = manifest({
    requires: { capabilities: { location: true }, permissions: { camera: true } },
  });
  const input = mutationInput('ankh-screen-requirements/permissions:remove', undefined);
  const result = applyManifestScreenMutation(authored, input);

  if (result.status !== 'updated') throw new Error('Expected the family to be cleared.');
  expect(result.manifest.screens.detail?.requires).toEqual({ capabilities: { location: true } });
});

test('carries screen identity on every event and never edits identity', () => {
  const events = screenEvents(configure());

  expect(events.length).toBeGreaterThan(0);
  for (const { target } of events) {
    expect(ordinaryInvocation(target)?.input?.screenId).toEqual({
      kind: 'literal',
      value: 'detail',
    });
    expect(ordinaryInvocation(target)?.input?.pathPrefix).toEqual({
      kind: 'literal',
      value: ordinaryInvocation(target)?.capability === METADATA ? [] : ['requires'],
    });
  }
  const ids = events.map(({ componentId }) => componentId);
  expect(ids.filter((id) => id.startsWith('ankh-screen-metadata/id'))).toEqual([]);
});

test.each([
  {},
  { mutationCapabilities: AUTHORITY.mutationCapabilities },
  { mutationContext: CONTEXT },
] as const)('stays read-only without both screen capabilities and host context', (options) => {
  expect(screenEvents(configure(options))).toEqual([]);
});

test('stays read-only without a selected screen identity', () => {
  const [theme] = Object.values(manifest().themes);
  if (theme === undefined) throw new Error('Fixture theme is missing.');
  const authored = createAnkhAuthoringConfiguration({
    ...AUTHORITY,
    screenRequirements: {},
    statePaths: {
      screenRequirements: ['authoring', 'requirements'],
      theme: ['authoring', 'theme'],
    },
    theme,
  });

  expect(screenEvents(authored)).toEqual([]);
});
