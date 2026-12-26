import { expect, test } from 'bun:test';

import type { AppManifest, BindingInvocation, BindingValue, UiNode } from '@ankhorage/contracts';
import {
  composeRuntimeCapabilityExecutor,
  createRuntimeMemoryStateAdapter,
  dispatchRuntimeComponentEvent,
  resolveRuntimeBindingValueSync,
} from '@ankhorage/runtime';

import { resolveTemplate } from '../src/index';

/*** Find the Channels node with its stable authoring identity. */
function findNode(node: UiNode, id: string): UiNode | undefined {
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const match = findNode(child, id);
    if (match !== undefined) return match;
  }
  return undefined;
}

/*** Read a button's declared host operations. */
function pressTargets(manifest: AppManifest, componentId: string): readonly BindingInvocation[] {
  const binding = new Map(Object.entries(manifest.dataBindings ?? {})).get(componentId);
  return binding?.events?.press?.map(({ target }) => target) ?? [];
}

/*** Read the first host operation of a button, skipping local state steps. */
function operation(manifest: AppManifest, componentId: string): BindingInvocation | undefined {
  return pressTargets(manifest, componentId).find(({ capability }) =>
    capability.startsWith('api.'),
  );
}

test('Social Media Manager exposes the host-owned responsive Channels workspace', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { channels } = manifest.screens;
  if (channels === undefined) throw new Error('Missing Social Media Manager channels screen.');

  expect(channels.dataLoaders).toContainEqual({
    capability: 'api.social-manager.projects.social.connections.list',
    result: 'social-manager.projects.social.connections.list',
  });
  expect(findNode(channels.root, 'channels-layout')).toMatchObject({
    props: { direction: { base: 'column', xl: 'row' } },
  });
  expect(findNode(channels.root, 'channels-table')).toMatchObject({
    type: 'DataTable',
    props: { rowKey: 'connectionId' },
  });
  expect(findNode(channels.root, 'channels-supported-table')).toMatchObject({
    type: 'DataTable',
    props: { rowKey: 'providerId' },
  });
  expect(JSON.stringify(manifest.navigator)).toContain('"path":"/channels"');
  expect(operation(manifest, 'channels-refresh')?.capability).toBe(
    'api.social-manager.projects.social.connections.refresh',
  );
  expect(operation(manifest, 'channels-reconnect')?.capability).toBe(
    'api.social-manager.projects.social.connections.reconnect',
  );
  expect(
    manifest.dataBindings?.['channels-supported-table']?.events?.action?.map(
      ({ target }) => target.capability,
    ),
  ).toContain('api.social-manager.projects.social.connections.connect');
  expect(operation(manifest, 'channels-disconnect')).toMatchObject({
    capability: 'api.social-manager.projects.social.connections.disconnect',
    input: {
      connectionId: { value: { path: 'channels.connectionId' } },
      targetId: { value: { path: 'channels.targetId' } },
    },
  });
  expect(JSON.stringify(manifest)).not.toContain('clientSecret');
});

/*** Resolve one bound property against a host connection list and session state. */
function resolveProp(
  componentId: string,
  prop: string,
  connections: readonly Record<string, string>[] | undefined,
  state: Record<string, string> = {},
): unknown {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const props = new Map(Object.entries(manifest.dataBindings ?? {})).get(componentId)?.props;
  const binding = new Map(Object.entries(props ?? {})).get(prop);
  if (binding === undefined) throw new Error(`Missing ${componentId}.${prop} binding.`);
  const stateAdapter = createRuntimeMemoryStateAdapter();
  for (const [path, value] of Object.entries(state)) {
    stateAdapter.set(`social-media-manager.${path}`, value);
  }
  return resolveRuntimeBindingValueSync(binding, {
    resultLifecycle:
      connections === undefined
        ? { 'social-manager.projects.social.connections.list': 'loading' }
        : {},
    resultSlots:
      connections === undefined
        ? {}
        : { 'social-manager.projects.social.connections.list': [...connections] },
    stateAdapter,
  });
}

const instagram = {
  authorizationProvenance: 'provider',
  accountId: 'account-1',
  connectionId: 'connection-1',
  provider: 'instagram-login',
  status: 'connected',
};

test('Channels derives platform availability from the host connection list', () => {
  const rows = (connections?: readonly Record<string, string>[]) =>
    (
      resolveProp('channels-supported-table', 'rows', connections) as readonly {
        readonly providerId: string;
      }[]
    ).map(({ providerId }) => providerId);

  expect(rows([])).toEqual(['facebook-login', 'instagram-login', 'linkedin', 'pinterest']);
  expect(rows([instagram])).toEqual(['facebook-login', 'linkedin', 'pinterest']);
  // Nothing is claimed about any platform while the list is unavailable.
  expect(rows(undefined)).toEqual([]);
  expect(resolveProp('channels-supported', 'when', undefined)).toBe(false);
  expect(resolveProp('channels-connected', 'when', undefined)).toBe(false);
  expect(resolveProp('channels-connected', 'when', [])).toBe(true);
});

test('Channels reports connected accounts and loading from the host list', () => {
  const status = (connections?: readonly Record<string, string>[]) =>
    resolveProp('channels-connections-status', 'text', connections);

  expect(
    status([
      instagram,
      { ...instagram, authorizationProvenance: 'local-fixture' },
      { ...instagram, authorizationProvenance: 'unknown' },
      { ...instagram, status: 'reconnect-required' },
    ]),
  ).toBe('Connected provider accounts: 1 · Local test accounts: 1 · Unknown origin: 1');
  expect(status(undefined)).toBe('Loading accounts…');
});

test('Channels offers disconnection only with a returned destination', () => {
  expect(resolveProp('channels-disconnect-region', 'when', [instagram])).toBe(false);
  expect(
    resolveProp('channels-disconnect-region', 'when', [instagram], {
      'channels.targetId': 'target-1',
    }),
  ).toBe(true);
});

/*** Dispatch one authored event against stubbed host responses and record the operations used. */
async function dispatch(
  componentId: string,
  eventName: 'press' | 'rowActivate',
  stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>,
  responses: Readonly<Record<string, BindingValue>>,
): Promise<readonly string[]> {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const operations: string[] = [];
  await dispatchRuntimeComponentEvent({
    dataBindings: manifest.dataBindings ?? {},
    event: {
      payload: eventName === 'rowActivate' ? { rowId: 'connection-1' } : {},
      sourceNodeId: componentId,
      type: eventName === 'rowActivate' ? 'dataTable.rowActivate' : 'button.press',
    },
    eventName,
    executeCapability: composeRuntimeCapabilityExecutor({
      apiCapabilityExecutor: ({ capability }) => {
        const operation = capability.replace('api.social-manager.projects.social.connections.', '');
        operations.push(operation);
        const data = new Map(Object.entries(responses)).get(operation);
        return Promise.resolve(
          data === undefined
            ? { diagnostics: [], ok: false as const }
            : { data, ok: true as const },
        );
      },
      stateAdapter,
    }),
    node: { id: componentId, type: 'View' },
    stateAdapter,
  });
  return operations;
}

/*** Read one Channels session value. */
function channelState(
  stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>,
  path: string,
): unknown {
  const result = stateAdapter.get(`social-media-manager.channels.${path}`);
  return result.ok ? result.data : undefined;
}

test('Selecting an account keeps only the destination the host returned for it', async () => {
  const stateAdapter = createRuntimeMemoryStateAdapter();
  stateAdapter.set('social-media-manager.channels.targetId', 'stale-target');

  await dispatch('channels-table', 'rowActivate', stateAdapter, {
    health: { status: 'active' },
  });
  expect(channelState(stateAdapter, 'connectionId')).toBe('connection-1');
  expect(channelState(stateAdapter, 'targetId')).toBeUndefined();

  await dispatch('channels-table', 'rowActivate', stateAdapter, {
    'destinations.list': [{ granted: true, target: { targetId: 'target-1' } }],
    health: { status: 'active' },
  });
  expect(channelState(stateAdapter, 'targetId')).toBe('target-1');
});

test('Disconnect keeps the selection until the host confirms revocation', async () => {
  const stateAdapter = createRuntimeMemoryStateAdapter();
  stateAdapter.set('social-media-manager.channels.connectionId', 'connection-1');
  stateAdapter.set('social-media-manager.channels.targetId', 'target-1');
  const press = (responses: Readonly<Record<string, BindingValue>>) =>
    dispatch('channels-disconnect', 'press', stateAdapter, responses);

  expect(await press({})).toEqual(['disconnect']);
  expect(channelState(stateAdapter, 'connectionId')).toBe('connection-1');
  expect(channelState(stateAdapter, 'notice')).toBeUndefined();

  await press({ disconnect: { status: 'revocation-pending' }, list: [] });
  expect(channelState(stateAdapter, 'connectionId')).toBe('connection-1');
  expect(channelState(stateAdapter, 'notice')).toContain('waiting for the provider');

  await press({ disconnect: { status: 'revoked' }, list: [] });
  expect(channelState(stateAdapter, 'connectionId')).toBeUndefined();
  expect(channelState(stateAdapter, 'notice')).toBe('Account disconnected.');
});

const attemptSlot = 'social-manager.projects.social.connections.connect';

/*** Build the authorization attempt a trusted host returns for one authorization boundary. */
function attempt(authorizationUrl: string): Record<string, string> {
  return { attemptId: 'attempt-1', authorizationUrl, expiresAt: '2026-12-26T00:00:00Z' };
}

/*** Resolve whether one authorization region is shown for a host-returned attempt. */
function regionShown(
  componentId: string,
  authorizationUrl: string,
  state: Record<string, string> = {},
): unknown {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const binding = manifest.dataBindings?.[componentId]?.props?.when;
  if (binding === undefined) throw new Error(`Missing ${componentId}.when binding.`);
  const stateAdapter = createRuntimeMemoryStateAdapter();
  for (const [path, value] of Object.entries(state)) {
    stateAdapter.set(`social-media-manager.${path}`, value);
  }
  return resolveRuntimeBindingValueSync(binding, {
    resultSlots: { [attemptSlot]: attempt(authorizationUrl) },
    stateAdapter,
  });
}

/*** Press the in-app test account action and record the callbacks sent to the trusted host. */
async function addTestAccount(
  authorizationUrl: string,
  completion: BindingValue | undefined,
  stateAdapter = createRuntimeMemoryStateAdapter(),
): Promise<readonly unknown[]> {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const calls: unknown[] = [];
  await dispatchRuntimeComponentEvent({
    dataBindings: manifest.dataBindings ?? {},
    event: { payload: {}, sourceNodeId: 'channels-add-test-account', type: 'button.press' },
    eventName: 'press',
    executeCapability: composeRuntimeCapabilityExecutor({
      apiCapabilityExecutor: ({ capability, input }) => {
        const operation = capability.replace('api.social-manager.projects.social.connections.', '');
        calls.push(operation === 'complete' ? input : operation);
        const data = operation === 'complete' ? completion : [];
        return Promise.resolve(
          data === undefined
            ? { diagnostics: [], ok: false as const }
            : { data, ok: true as const },
        );
      },
      stateAdapter,
    }),
    node: { id: 'channels-add-test-account', type: 'View' },
    resultSlots: { [attemptSlot]: attempt(authorizationUrl) },
    stateAdapter,
  });
  return calls;
}

const fixtureUrl = 'local-fixture://social-manager/authorize/linkedin/attempt-1';
const providerUrl = 'https://provider.example/authorize?attempt=attempt-1';

test('A local fixture attempt is completed inside the app', async () => {
  for (const prefix of ['channels', 'onboarding']) {
    expect(regionShown(`${prefix}-test-account`, fixtureUrl)).toBe(true);
    expect(regionShown(`${prefix}-authorization`, fixtureUrl)).toBe(false);
  }

  const stateAdapter = createRuntimeMemoryStateAdapter();
  expect(
    await addTestAccount(
      fixtureUrl,
      { connection: { connectionId: 'connection-1' } },
      stateAdapter,
    ),
  ).toEqual([{ attemptId: 'attempt-1', payload: 'local-fixture:linkedin:authorized' }, 'list']);
  expect(channelState(stateAdapter, 'notice')).toBe('Local test account connected.');
  expect(
    regionShown('channels-test-account', fixtureUrl, {
      'channels.completedAttemptId': 'attempt-1',
    }),
  ).toBe(false);
});

test('A failed fixture completion reports nothing as connected', async () => {
  const stateAdapter = createRuntimeMemoryStateAdapter();

  expect(await addTestAccount(fixtureUrl, undefined, stateAdapter)).toHaveLength(1);
  expect(channelState(stateAdapter, 'notice')).toBeUndefined();
  expect(channelState(stateAdapter, 'completedAttemptId')).toBeUndefined();
});

test('A provider authorization is never completed by the app', async () => {
  expect(regionShown('channels-test-account', providerUrl)).toBe(false);
  expect(regionShown('channels-authorization', providerUrl)).toBe(true);
  expect(await addTestAccount(providerUrl, { connection: {} })).toEqual([]);
});

test('Channels hides refresh for a connection of unknown origin', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const binding = manifest.dataBindings?.['channels-refresh-region']?.props?.when;
  if (binding === undefined) throw new Error('Missing refresh visibility binding.');
  const shown = (authorizationProvenance: string) =>
    resolveRuntimeBindingValueSync(binding, {
      capabilityValues: { 'context.item': { ...instagram, authorizationProvenance } },
    });

  expect(shown('unknown')).toBe(false);
  expect(shown('local-fixture')).toBe(true);
  expect(shown('provider')).toBe(true);
});
