import { expect, test } from 'bun:test';

import type { BindingValue } from '@ankhorage/contracts';
import {
  composeRuntimeCapabilityExecutor,
  createRuntimeMemoryStateAdapter,
  dispatchRuntimeComponentEvent,
  resolveRuntimeBindingValueSync,
} from '@ankhorage/runtime';

import { resolveTemplate } from '../src/index';

/*** Read one Channels session value. */
function sessionState(
  stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>,
  path: string,
): unknown {
  const result = stateAdapter.get(`social-media-manager.channels.${path}`);
  return result.ok ? result.data : undefined;
}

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
  const binding = new Map(Object.entries(manifest.dataBindings ?? {})).get(componentId)?.props
    ?.when;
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
  expect(sessionState(stateAdapter, 'notice')).toBe('Local test account connected.');
  expect(
    regionShown('channels-test-account', fixtureUrl, {
      'channels.completedAttemptId': 'attempt-1',
    }),
  ).toBe(false);
});

test('A failed fixture completion reports nothing as connected', async () => {
  const stateAdapter = createRuntimeMemoryStateAdapter();

  expect(await addTestAccount(fixtureUrl, undefined, stateAdapter)).toHaveLength(1);
  expect(sessionState(stateAdapter, 'notice')).toBeUndefined();
  expect(sessionState(stateAdapter, 'completedAttemptId')).toBeUndefined();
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
      capabilityValues: { 'context.item': { authorizationProvenance, status: 'connected' } },
    });

  expect(shown('unknown')).toBe(false);
  expect(shown('local-fixture')).toBe(true);
  expect(shown('provider')).toBe(true);
});
