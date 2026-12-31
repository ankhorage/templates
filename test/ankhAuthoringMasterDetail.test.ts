import { expect, test } from 'bun:test';

import {
  type AppManifest,
  type BindingExpression,
  parseAppManifest,
  type UiNode,
} from '@ankhorage/contracts';
import type { MasterDetailRelationship, StackNavigatorNode } from '@ankhorage/contracts/navigator';

import {
  applyManifestMasterDetailMutation,
  createAnkhAuthoringConfiguration,
  createManifestMasterDetailMutationInput,
} from '../src/authoring';
import { resolveTemplate } from '../src/index.js';
import type { AnkhAuthoringMasterDetailMutationRequest } from '../src/types/manifest-authoring.js';

import { isBindingInvocationEvent } from './fixtures/isBindingInvocation.js';

const CAPABILITY = 'host.navigator.master-detail';
const PATH = ['companies'] as const;
const STACKED = { compact: 'stack', expanded: 'stack', medium: 'stack' } as const;
const RELATIONSHIP = {
  detailRouteName: 'company',
  masterRouteName: 'list',
  presentation: STACKED,
} as const;

const ROUTES = [
  { name: 'list', path: '/companies', screenId: 'companies' },
  { expoRouterPath: '[uid]', name: 'company', path: '/companies/:uid', screenId: 'company' },
  { expoRouterPath: 'people/[uid]', name: 'person', path: '/people/:uid', screenId: 'person' },
  { name: 'about', path: '/about', screenId: 'about' },
];

function companiesStack(masterDetail?: MasterDetailRelationship): StackNavigatorNode {
  return {
    initialRouteName: 'list',
    routes: ROUTES,
    type: 'stack',
    ...(masterDetail === undefined ? {} : { masterDetail }),
  };
}

function manifest(stack: StackNavigatorNode = companiesStack()): AppManifest {
  const base = resolveTemplate('food_drink', 'nutriflow').createAppManifest();
  const screens = Object.fromEntries(
    ['companies', 'company', 'person', 'about'].map((id) => [
      id,
      { id, name: id, root: { id: `${id}-root`, type: 'Screen' } },
    ]),
  );
  const parsed = parseAppManifest({
    ...base,
    navigator: { routes: [{ name: 'companies', navigator: stack }], type: 'slot' },
    screens,
  });
  if (!parsed.ok) throw new Error(parsed.message);
  return parsed.manifest;
}

function stackOf(value: AppManifest): StackNavigatorNode {
  const nested = value.navigator.routes[0]?.navigator;
  if (nested?.type !== 'stack') throw new Error('Fixture Stack is missing.');
  return nested;
}

function configure(value: AppManifest, navigatorPath: readonly string[] = PATH) {
  const [theme] = Object.values(value.themes);
  if (theme === undefined) throw new Error('Fixture theme is missing.');
  return createAnkhAuthoringConfiguration({
    masterDetail: { manifest: value, navigatorPath },
    mutationCapabilities: { masterDetail: CAPABILITY },
    mutationContext: { input: { projectId: { kind: 'literal', value: 'project-1' } } },
    statePaths: { masterDetail: ['authoring', 'stack'], theme: ['authoring', 'theme'] },
    theme,
  });
}

function nodes(node: UiNode): readonly UiNode[] {
  return [node, ...(node.children ?? []).flatMap(nodes)];
}

/*** Read the choices of every select in the projected relationship, keyed by control id. */
function selectValues(value: AppManifest): Record<string, readonly unknown[]> {
  const screen = configure(value).screens['master-detail'];
  if (screen === undefined) throw new Error('Master-detail screen is missing.');
  return Object.fromEntries(
    nodes(screen)
      .filter(({ type }) => type === 'Select')
      .map(({ id, props }) => [
        id.replace(/^ankh-master-detail[:/.-]*/u, ''),
        (props?.options as readonly { readonly value: unknown }[]).map((option) => option.value),
      ]),
  );
}

/*** Replay one emitted mutation through the request a host receives. */
function apply(value: AppManifest, mutation: Record<string, unknown>) {
  return applyManifestMasterDetailMutation(
    value,
    createManifestMasterDetailMutationInput({
      ...mutation,
      navigatorPath: PATH,
      projectId: 'project-1',
    } as unknown as AnkhAuthoringMasterDetailMutationRequest),
  );
}

function updated(result: ReturnType<typeof apply>): AppManifest {
  if (result.status !== 'updated') throw new Error(result.diagnostics[0]?.message);
  return result.manifest;
}

/*** Find the value the add control writes for an absent relationship. */
function addedRelationship(value: AppManifest): unknown {
  const events = Object.values(configure(value).dataBindings).flatMap((binding) =>
    Object.values(binding.events ?? {}).flat(),
  );
  const inputs = events.filter(isBindingInvocationEvent).map(({ target }) => target.input);
  const add = inputs.find(
    (input) =>
      (input?.kind as (BindingExpression & { value?: unknown }) | undefined)?.value === 'set',
  );
  return (add?.value as (BindingExpression & { value?: unknown }) | undefined)?.value;
}

test('offers only the initial route and eligible sibling detail routes', () => {
  const value = manifest(companiesStack(RELATIONSHIP));
  const authored = configure(value);

  expect(authored.routes.find(({ id }) => id === 'master-detail')).toEqual({
    availability: 'manifest-ready',
    id: 'master-detail',
    pathname: '/ankh/navigation/master-detail',
  });
  expect(authored.manifestMutationCapabilities).toEqual([CAPABILITY]);
  const selects = Object.values(selectValues(value));
  expect(selects).toContainEqual(['list']);
  expect(selects).toContainEqual(['company', 'person']);
  expect(selects.filter((options) => options.join() === 'split,stack')).toHaveLength(3);
});

test('adds, edits and removes the relationship without changing the navigation tree', () => {
  const original = manifest();
  const relationship = addedRelationship(original);
  expect(relationship).toEqual(RELATIONSHIP);

  const added = updated(
    apply(original, { kind: 'set', path: ['masterDetail'], value: relationship }),
  );
  expect(stackOf(added)).toEqual({ ...companiesStack(), masterDetail: RELATIONSHIP });

  const split = updated(
    apply(added, {
      kind: 'set',
      path: ['masterDetail', 'presentation', 'expanded'],
      value: 'split',
    }),
  );
  const retargeted = updated(
    apply(split, { kind: 'set', path: ['masterDetail', 'detailRouteName'], value: 'person' }),
  );
  expect(stackOf(retargeted).masterDetail).toEqual({
    detailRouteName: 'person',
    masterRouteName: 'list',
    presentation: { compact: 'stack', expanded: 'split', medium: 'stack' },
  });
  expect(stackOf(retargeted).routes).toEqual(stackOf(original).routes);
  expect(retargeted.screens).toEqual(original.screens);
  expect(parseAppManifest(JSON.parse(JSON.stringify(retargeted)))).toEqual({
    manifest: retargeted,
    ok: true,
  });

  const removed = updated(apply(retargeted, { kind: 'unset', path: ['masterDetail'] }));
  expect(removed).toEqual(original);
});

test('rejects relationships the Contracts and Navigator owners do not accept', () => {
  const value = manifest(companiesStack(RELATIONSHIP));
  const set = (path: readonly string[], next: unknown) =>
    apply(value, { kind: 'set', path, value: next });

  expect(set(['masterDetail', 'detailRouteName'], 'about')).toMatchObject({
    diagnostics: [{ code: 'invalid-manifest' }],
    status: 'rejected',
  });
  expect(set(['masterDetail', 'presentation', 'medium'], 'tiles')).toMatchObject({
    diagnostics: [{ code: 'structure-mutation-rejected' }],
  });
  expect(set(['routes'], [])).toMatchObject({
    diagnostics: [{ code: 'out-of-scope-mutation' }],
  });

  const javascript = manifest({
    implementation: 'javascript',
    initialRouteName: 'list',
    masterDetail: RELATIONSHIP,
    routes: ROUTES,
    type: 'stack',
  });
  expect(
    apply(javascript, {
      kind: 'set',
      path: ['masterDetail', 'presentation', 'expanded'],
      value: 'split',
    }),
  ).toMatchObject({ diagnostics: [{ code: 'invalid-manifest' }], status: 'rejected' });
});

test('reports why a Stack cannot be authored', () => {
  const value = manifest();
  const unrelated = configure(value, ['missing']);

  expect(unrelated.screens['master-detail']).toBeUndefined();
  expect(unrelated.routes.find(({ id }) => id === 'master-detail')).toMatchObject({
    availability: 'unavailable',
    reason: 'The navigator path addresses no Stack.',
  });
  expect(
    applyManifestMasterDetailMutation(value, {
      mutation: { kind: 'unset', path: ['masterDetail'] },
      navigatorPath: [],
    }),
  ).toMatchObject({ diagnostics: [{ code: 'missing-stack' }] });
});
