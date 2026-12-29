import { expect, mock, test } from 'bun:test';

import type {
  AppManifest,
  BindingInvocation,
  BindingValue,
  StateAdapter,
  UiNode,
} from '@ankhorage/contracts';
import { createNavigatorPlan } from '@ankhorage/navigator';

import { resolveTemplate, validateTemplateManifest } from '../src/index';

import { isBindingInvocation } from './fixtures/isBindingInvocation.js';

await mock.module('react-native', () => ({
  StyleSheet: { create: <T>(styles: T) => styles },
  Text: () => null,
  View: () => null,
}));

const runtime = await import('@ankhorage/runtime');

/*** Find one semantic node without coupling acceptance to the authoring layout. */
function findNode(node: UiNode, id: string): UiNode | undefined {
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const match = findNode(child, id);
    if (match !== undefined) return match;
  }
  return undefined;
}

/*** Read the ordered invocation targets authored for one component press event. */
function pressTargets(manifest: AppManifest, componentId: string): readonly BindingInvocation[] {
  const binding = new Map(Object.entries(manifest.dataBindings ?? {})).get(componentId);
  return (binding?.events?.press ?? []).map(({ target }) => target).filter(isBindingInvocation);
}

/*** Dispatch one supported workflow action through the released Runtime state boundary. */
async function dispatchWorkflowAction(
  manifest: AppManifest,
  stateAdapter: StateAdapter,
  screenId: string,
  nodeId: string,
  eventName: 'changeText' | 'press' | 'valueChange' = 'press',
  payload: Record<string, BindingValue> = {},
): Promise<void> {
  const screen = Object.values(manifest.screens).find(({ id }) => id === screenId);
  if (screen === undefined) throw new Error(`Missing Social Media Manager screen ${screenId}.`);
  const node = findNode(screen.root, nodeId);
  if (node === undefined || manifest.dataBindings === undefined) {
    throw new Error(`Missing Social Media Manager workflow action ${nodeId}.`);
  }
  await runtime.dispatchRuntimeComponentEvent({
    dataBindings: manifest.dataBindings,
    event: {
      payload,
      sourceNodeId: nodeId,
      type:
        eventName === 'press'
          ? 'button.press'
          : eventName === 'valueChange'
            ? 'select.valueChange'
            : 'textInput.changeText',
    },
    eventName,
    executeCapability: runtime.composeRuntimeCapabilityExecutor({
      apiCapabilityExecutor: () => Promise.resolve({ diagnostics: [], ok: false as const }),
      stateAdapter,
    }),
    node,
  });
}

test('Social Media Manager is a release-valid portable social community template', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();

  expect(validateTemplateManifest(manifest, 'release')).toMatchObject({
    status: 'ready',
    diagnostics: [],
  });
  expect(Object.keys(manifest.screens)).toEqual([
    'sign-in',
    'sign-up',
    'channels',
    'onboarding',
    'calendar',
    'content',
    'library',
    'more',
    'approvals',
    'analytics',
    'audit',
    'automation',
  ]);
  expect(JSON.parse(JSON.stringify(manifest))).toEqual(manifest);
  expect(
    createNavigatorPlan(manifest.navigator, {
      platform: 'ios',
      responsiveSize: 'compact',
      expoRouterVersion: '57.0.18',
    }).diagnostics.filter(({ severity }) => severity === 'error'),
  ).toEqual([]);
});

test('Social Media Manager declares server-authoritative Social Manager operations without session business state', async () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const stateAdapter = runtime.createRuntimeMemoryStateAdapter();

  await dispatchWorkflowAction(
    manifest,
    stateAdapter,
    'content',
    'composer-title-input',
    'changeText',
    { value: 'Idea' },
  );

  expect(JSON.stringify(stateAdapter.get('social-media-manager.workflow'))).not.toContain(
    '"stage":"draft"',
  );
  expect(manifest.infra.apis?.['social-manager']).toMatchObject({
    basePath: '/api/social-manager',
    handlers: {
      'projects.social.drafts.create': {
        capability: 'projects.social.drafts.create',
      },
      'projects.social.publications.approval.resolve': {
        capability: 'projects.social.publications.approval.resolve',
      },
      'projects.social.publications.receipts.list': {
        capability: 'projects.social.publications.receipts.list',
      },
    },
  });
  expect(pressTargets(manifest, 'schedule-confirm').map(({ capability }) => capability)).toContain(
    'api.social-manager.projects.social.publications.schedule',
  );
  expect(
    pressTargets(manifest, 'composer-publish-now').map(({ capability }) => capability),
  ).toContain('api.social-manager.projects.social.publications.publish');
  expect(JSON.stringify(manifest)).not.toContain('published successfully');
});

test('Social Media Manager records optional AI provider metadata without a credential payload', async () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const stateAdapter = runtime.createRuntimeMemoryStateAdapter();

  await dispatchWorkflowAction(
    manifest,
    stateAdapter,
    'onboarding',
    'onboarding-ai-provider',
    'valueChange',
    { value: 'host-managed-ai' },
  );

  expect(stateAdapter.get('social-media-manager.ai-provider')).toEqual({
    data: {
      credentialStorage: 'host-managed',
      provider: 'host-managed-ai',
      secretPayload: false,
    },
    ok: true,
  });
  expect(JSON.stringify(manifest)).not.toContain('sk-');
});

test('Social Media Manager creates, updates, previews, and publishes exact host-owned draft revisions', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const autosave = (manifest.dataBindings?.['composer-title-input']?.events?.changeText ?? [])
    .map(({ target }) => target)
    .filter(isBindingInvocation);
  const updateDraft = autosave.find(
    ({ capability }) => capability === 'api.social-manager.projects.social.drafts.update',
  );
  const createDraft = autosave.find(
    ({ capability }) => capability === 'api.social-manager.projects.social.drafts.create',
  );

  expect(updateDraft?.input).toMatchObject({
    draftId: { capability: 'state.social-media-manager', path: 'draft.id' },
    body: {
      fields: {
        expectedRevision: { capability: 'state.social-media-manager', path: 'draft.revision' },
      },
    },
  });
  expect(createDraft?.input).toMatchObject({
    body: { fields: { destinations: { kind: 'fallback' } } },
  });
  expect(JSON.stringify(createDraft?.input)).toContain('draft.selectedDestinations');
  expect(JSON.stringify(createDraft?.input)).toContain('draft.text');
  expect(JSON.stringify(createDraft?.input)).toContain('draft.title');
  const requestInput = (componentId: string, operation: string) =>
    pressTargets(manifest, componentId).find(({ capability }) => capability.endsWith(operation))
      ?.input;
  expect(requestInput('composer-preview-draft', 'preview.prepare')).toMatchObject({
    draftId: { capability: 'state.social-media-manager', path: 'draft.id' },
    revision: { capability: 'state.social-media-manager', path: 'draft.revision' },
    destinationIndex: { capability: 'state.social-media-manager', path: 'draft.selectedIndex' },
  });
  expect(manifest.dataBindings?.['composer-preview-text']?.props?.text?.value).toMatchObject({
    value: { capability: 'state.social-media-manager', path: 'preview.text' },
  });
  expect(requestInput('composer-publish-now', 'publications.publish')).toMatchObject({
    draftId: { capability: 'state.social-media-manager', path: 'draft.id' },
    revision: { capability: 'state.social-media-manager', path: 'draft.revision' },
    destinationIndex: { capability: 'state.social-media-manager', path: 'draft.selectedIndex' },
  });
});

test('Social Media Manager binds host-owned provider connections without exposing credentials', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { onboarding } = manifest.screens;
  if (onboarding === undefined) throw new Error('Missing Social Media Manager onboarding screen.');

  expect(onboarding.dataLoaders).toContainEqual({
    capability: 'api.social-manager.projects.social.connections.list',
    result: 'social-manager.projects.social.connections.list',
  });
  const connectionAction = pressTargets(manifest, 'onboarding-connect-provider').find(
    ({ capability }) => capability.startsWith('api.'),
  );
  expect(connectionAction).toMatchObject({
    capability: 'api.social-manager.projects.social.connections.connect',
  });
  if (connectionAction?.input === undefined) {
    throw new Error('Missing Social Media Manager connection action.');
  }
  expect(JSON.stringify(connectionAction.input.requestedScopes)).toContain(
    'instagram_business_content_publishing',
  );
  expect(JSON.stringify(manifest)).not.toContain('clientSecret');
});

test('Social Media Manager selects released host accounts, destinations, and media without manual identifiers', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const serialized = JSON.stringify(manifest);

  expect(serialized).not.toContain('composer-connection-id');
  expect(serialized).not.toContain('composer-target-id');
  expect(manifest.screens.content?.dataLoaders).toContainEqual({
    capability: 'api.social-manager.projects.social.connections.list',
    result: 'social-manager.projects.social.connections.list',
  });
  expect(
    pressTargets(manifest, 'composer-connection-choice').map(({ capability }) => capability),
  ).toContain('api.social-manager.projects.social.connections.destinations.list');
  const useInPost = pressTargets(manifest, 'library-use-in-post');
  expect(useInPost.map(({ capability }) => capability)).toContain('navigator.navigate');
  expect(
    useInPost.find(({ capability }) => capability === 'navigator.navigate')?.input,
  ).toMatchObject({ route: { kind: 'literal', value: '/content' } });
  const selectedMedia = useInPost.find(
    ({ capability, input }) =>
      capability === 'state.set' &&
      JSON.stringify(input).includes('social-media-manager.draft.mediaId'),
  );
  expect(selectedMedia?.input).toMatchObject({
    value: { capability: 'state.social-media-manager', path: 'library.selectedMediaId' },
  });
});

test('Social Media Manager only starts authorization from a Connect action', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const providerNode = findNode(
    manifest.screens.channels?.root ?? { id: '', type: '' },
    'channels-provider',
  );
  const operations = (componentId: string) =>
    pressTargets(manifest, componentId)
      .map(({ capability }) => capability)
      .filter((capability) => capability.startsWith('api.'));
  const connect = ['api.social-manager.projects.social.connections.connect' as const];

  expect(
    (providerNode?.props?.options as readonly { readonly value: string }[]).map(
      ({ value }) => value,
    ),
  ).toEqual(['facebook-login', 'instagram-login', 'linkedin', 'pinterest']);
  expect(operations('channels-connect')).toEqual(connect);
  expect(operations('onboarding-connect-provider')).toEqual(connect);
  for (const prefix of ['channels', 'onboarding']) {
    expect(operations(`${prefix}-add-test-account`)).toContain(
      'api.social-manager.projects.social.connections.complete',
    );
  }
});

test('Social Media Manager resolves approvals and cancellations through released host operations', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();

  expect(pressTargets(manifest, 'approvals-approve')[0]).toMatchObject({
    capability: 'api.social-manager.projects.social.publications.approval.resolve',
    input: { approved: { value: true } },
  });
  expect(pressTargets(manifest, 'approvals-reject')[0]?.capability).toBe(
    'api.social-manager.projects.social.publications.approval.resolve',
  );
  expect(pressTargets(manifest, 'scheduled-queue-cancel')[0]?.capability).toBe(
    'api.social-manager.projects.social.publications.cancel',
  );
  const bound = Object.keys(manifest.dataBindings ?? {});
  expect(bound).toContain('history-list');
  expect(bound).toContain('receipt-item-resource');
});

test('Social Media Manager uses actual REST declarations', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const api = manifest.infra.apis?.['social-manager'];

  expect(
    api?.endpoints.social?.operations['projects.social.connections.destinations.list'],
  ).toMatchObject({
    request: {
      parameters: [
        { location: 'path', name: 'connectionId', required: true },
        { location: 'query', name: 'operation', required: true },
      ],
    },
    response: { schema: { type: 'array' } },
  });
  expect(api?.endpoints.social?.operations['projects.social.drafts.create']).toMatchObject({
    request: { schema: { required: ['title', 'text', 'mediaIds', 'destinations'] } },
    response: { status: 201 },
  });
  expect(JSON.stringify(manifest)).not.toContain('2026-12-04T10:00:00.000Z');
});
