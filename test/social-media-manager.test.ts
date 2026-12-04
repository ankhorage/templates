import type { AppManifest, BindingValue, StateAdapter, UiNode } from '@ankhorage/contracts';
import { createNavigatorPlan } from '@ankhorage/navigator';
import { expect, mock, test } from 'bun:test';

import { resolveTemplate, validateTemplateManifest } from '../src/index';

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

/*** Dispatch one supported workflow action through the released Runtime state boundary. */
async function dispatchWorkflowAction(
  manifest: AppManifest,
  stateAdapter: StateAdapter,
  screenId: string,
  nodeId: string,
  eventName: 'press' | 'valueChange' | 'changeText' = 'press',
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
    'onboarding',
    'calendar',
    'campaigns',
    'library',
    'composer',
    'preview',
    'approvals',
    'approval-detail',
    'schedule',
    'queue',
    'notifications',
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

  await dispatchWorkflowAction(manifest, stateAdapter, 'composer', 'composer-save-draft');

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
  expect(
    manifest.dataBindings?.['composer-save-draft']?.events?.press?.[0]?.target.capability,
  ).toBe('api.social-manager.projects.social.drafts.create');
  expect(manifest.dataBindings?.['schedule-confirm']?.events?.press?.[0]?.target.capability).toBe(
    'api.social-manager.projects.social.publications.schedule',
  );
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

test('Social Media Manager retains actual draft input in the active Runtime session', async () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const stateAdapter = runtime.createRuntimeMemoryStateAdapter();

  await dispatchWorkflowAction(
    manifest,
    stateAdapter,
    'composer',
    'composer-title-input',
    'changeText',
    { value: 'Launch day' },
  );
  await dispatchWorkflowAction(
    manifest,
    stateAdapter,
    'composer',
    'composer-caption',
    'changeText',
    { value: 'A real provider-backed draft.' },
  );

  expect(stateAdapter.get('social-media-manager.draft.title')).toMatchObject({
    data: 'Launch day',
    ok: true,
  });
  expect(stateAdapter.get('social-media-manager.draft.text')).toMatchObject({
    data: 'A real provider-backed draft.',
    ok: true,
  });
});

test('Social Media Manager binds host draft and preview results', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();

  expect(
    manifest.dataBindings?.['composer-save-draft']?.events?.press?.[0]?.target.input,
  ).toMatchObject({
    destinations: { kind: 'array' },
    text: {
      value: { capability: 'state.social-media-manager', path: 'draft.text' },
    },
    title: {
      value: { capability: 'state.social-media-manager', path: 'draft.title' },
    },
  });
  expect(
    manifest.dataBindings?.['composer-preview-draft']?.events?.press?.[0]?.target.input,
  ).toMatchObject({
    draftId: {
      result: 'social-manager.projects.social.drafts.create',
      path: 'id',
    },
    revision: {
      result: 'social-manager.projects.social.drafts.create',
      path: 'revision',
    },
  });
  expect(manifest.dataBindings?.['preview-instagram-copy']?.props?.text?.value).toMatchObject({
    value: {
      result: 'social-manager.projects.social.preview.prepare',
      path: 'text',
    },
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
  expect(
    manifest.dataBindings?.['onboarding-connect-provider']?.events?.press?.[0]?.target,
  ).toMatchObject({
    capability: 'api.social-manager.projects.social.connections.connect',
    input: {
      provider: {
        value: { capability: 'state.social-media-manager', path: 'connection.provider' },
      },
    },
  });
  expect(JSON.stringify(manifest)).not.toContain('clientSecret');
});

test('Social Media Manager keeps advanced automation explicitly blocked on the published Flow owner API', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { automation } = manifest.screens;
  if (automation === undefined) throw new Error('Missing Social Media Manager automation screen.');

  expect(findNode(automation.root, 'automation-unavailable')?.props?.disabled).toBe(true);
  expect(JSON.stringify(automation)).toContain('@ankhorage/zora/flow');
  expect(JSON.stringify(manifest)).not.toContain('published successfully');
});
