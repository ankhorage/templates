import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

import type { AppManifest, ScreenSpec, UiNode } from '@ankhorage/contracts';

import { resolveTemplate } from '../src/index';

import { isBindingInvocation } from './fixtures/isBindingInvocation.js';

const designAssetBundle = JSON.parse(
  readFileSync(
    'src/templates/categories/social-community/social-media-manager/design-assets.json',
    'utf8',
  ),
) as {
  readonly assets: readonly {
    readonly contentType: string;
    readonly mediaId: string;
    readonly role: string;
    readonly targetPath: string;
  }[];
};

function workspaceScreens(manifest: AppManifest): readonly (ScreenSpec | undefined)[] {
  return [
    manifest.screens.calendar,
    manifest.screens.content,
    manifest.screens.approvals,
    manifest.screens.channels,
    manifest.screens.library,
    manifest.screens.analytics,
  ];
}

/*** Assert that Social Media Manager composition uses declared owner props, not generic node styles. */
function expectOwnerLayoutProps(node: UiNode): void {
  expect(node.style).toBeUndefined();
  for (const child of node.children ?? []) expectOwnerLayoutProps(child);
  for (const children of Object.values(node.slots ?? {})) {
    for (const child of children) expectOwnerLayoutProps(child);
  }
}

function expectWorkspaceHeaders(manifest: AppManifest): void {
  for (const screen of workspaceScreens(manifest)) {
    if (screen === undefined) throw new Error('Missing Social Media Manager workspace screen.');
    expect(screen.root).toMatchObject({ type: 'View', props: { flex: 1, minHeight: 0 } });
    expect(screen.root.children?.[1]).toMatchObject({
      type: 'Screen',
      props: { width: 'wide', safeArea: ['left', 'right', 'bottom'] },
    });
    const appBar = workspaceHeader(screen);
    expect(appBar).toMatchObject({
      type: 'AppBar',
      props: { divider: true, safeAreaTop: true, title: 'Social Media Manager' },
    });
    expect(appBar?.slots?.branding).toEqual([
      expect.objectContaining({
        type: 'Icon',
        props: { source: { mediaId: 'social-manager-workspace-icon' }, size: 28, color: 'primary' },
      }),
    ]);
  }
}

/*** Resolve the branded header; More children only show it beside the sidebar. */
function workspaceHeader(screen: ScreenSpec) {
  const header = screen.root.children?.[0];
  return header?.type === 'AppBar' ? header : header?.children?.[1]?.children?.[0];
}

/*** Assert narrower widths give every More child one way back to More. */
function expectMoreChildBackNavigation(manifest: AppManifest): void {
  for (const id of ['channels', 'library', 'analytics'] as const) {
    const screen = new Map(Object.entries(manifest.screens)).get(id);
    const compact = screen?.root.children?.[0]?.children?.[0];
    expect(compact?.props).toMatchObject({ when: { base: true, lg: false } });
    expect(compact?.children?.[0]?.slots?.leading?.[0]).toMatchObject({
      id: `${id}-back`,
      type: 'IconButton',
      props: { iconName: 'chevron-back', label: 'Back' },
    });
    expect(manifest.dataBindings?.[`${id}-back`]).toMatchObject({
      events: {
        press: [
          {
            target: {
              capability: 'navigator.back',
              input: { fallback: { value: { route: '/more' } } },
            },
          },
        ],
      },
    });
  }
}

function expectMoreHeader(manifest: AppManifest): void {
  const moreHeader = manifest.screens.more?.root.children?.[0];
  if (moreHeader === undefined) throw new Error('Missing Social Media Manager More header.');
  expect(moreHeader).toMatchObject({
    type: 'AppBar',
    props: { inverted: true, subtitle: 'Social Media Manager', title: 'More' },
  });
  expect(moreHeader.slots?.branding).toHaveLength(1);
  expect(moreHeader.slots?.branding?.[0]).toMatchObject({
    type: 'Image',
    props: { source: { mediaId: 'social-manager-flow-mark' }, height: 32, width: 32 },
  });
}

/*** Assert each More row is one pressable card bound to its canonical route. */
function expectMoreDestinations(manifest: AppManifest): void {
  const content = manifest.screens.more?.root.children?.[1]?.children?.[0];
  expect(content?.id).toBe('more-workspace');
  expect(content?.children?.[0]).toMatchObject({ id: 'more-overview', type: 'View' });
  const destinations = content?.children?.[1];
  expect(destinations?.children?.map(({ id, type }) => [id, type])).toEqual([
    ['more-channels', 'Card'],
    ['more-assets', 'Card'],
    ['more-analytics', 'Card'],
    ['more-audit', 'Card'],
    ['more-automation', 'Card'],
  ]);
  for (const [id, route] of [
    ['more-channels', '/channels'],
    ['more-assets', '/library'],
    ['more-analytics', '/insights'],
    ['more-audit', '/audit'],
    ['more-automation', '/automation'],
  ] as const) {
    const binding = Object.entries(manifest.dataBindings ?? {}).find(([key]) => key === id)?.[1];
    expect(binding).toMatchObject({
      componentType: 'Card',
      events: {
        press: [
          { target: { capability: 'navigator.navigate', input: { route: { value: route } } } },
        ],
      },
    });
  }
}

function expectCalendarNewPostAction(manifest: AppManifest): void {
  const calendarHeader = manifest.screens.calendar?.root.children?.[0];
  const action = calendarHeader?.slots?.actions?.find(
    (candidate) => candidate.id === 'calendar-new-post',
  );
  if (action === undefined) throw new Error('Missing Calendar New post action.');

  expect(action).toMatchObject({ type: 'Button', props: { children: 'New post' } });
  const binding = manifest.dataBindings?.[action.id];
  if (binding === undefined) throw new Error('Missing Calendar New post binding.');
  expect(binding).toMatchObject({
    componentId: action.id,
    componentType: action.type,
  });
  expect(
    binding.events?.press?.some(
      ({ target }) => isBindingInvocation(target) && target.capability === 'navigator.navigate',
    ),
  ).toBe(true);
}

test('Social Media Manager uses Navigator’s approved responsive plum sidebar appearance', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();

  expect(manifest.navigator.routes[1]?.navigator).toMatchObject({
    presentation: 'responsive',
    responsive: { compact: 'bottom', expanded: 'sidebar', medium: 'rail' },
    appearance: {
      background: { themeRole: 'navigation.background' },
      foreground: { themeRole: 'navigation.foreground' },
      divider: { themeRole: 'navigation.divider' },
      interaction: {
        selected: { themeRole: 'navigation.selected' },
        hover: { themeRole: 'navigation.hover' },
        pressed: { themeRole: 'navigation.pressed' },
        disabled: { themeRole: 'navigation.disabled' },
        focus: { themeRole: 'navigation.focus' },
      },
      branding: {
        inline: true,
        logo: { mediaId: 'social-manager-flow-mark' },
        label: 'Social Media Manager',
      },
      sidebarBackground: { mediaId: 'social-manager-sidebar-wave' },
    },
  });
  expect(manifest.media?.assets['social-manager-flow-mark']).toMatchObject({
    contentType: 'image/svg+xml',
    source: { kind: 'bundled', path: 'assets/images/svg/social-manager-flow-mark.svg' },
  });
  const sidebarWave = manifest.media?.assets['social-manager-sidebar-wave'];
  if (sidebarWave === undefined) throw new Error('Missing Social Media Manager sidebar artwork.');
  expect(sidebarWave).toMatchObject({
    contentType: 'image/svg+xml',
    source: { kind: 'bundled', path: 'assets/images/svg/social-manager-sidebar-wave.svg' },
  });
});

test('Social Media Manager restores and guards sessions across signup, workspace, and sign-out', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  expect(manifest.navigator.initialRouteName).toBe('(workspace)');
  expect(manifest.navigator.routes.map(({ name }) => name)).toContain('sign-up');
  expect(manifest.navigator.routes.find(({ name }) => name === '(workspace)')?.guards).toEqual([
    'authenticated',
  ]);
  expect(manifest.navigator.routes.find(({ name }) => name === 'onboarding')?.guards).toEqual([
    'authenticated',
  ]);
  expect(manifest.infra.environments.local.auth?.flow).toMatchObject({
    signInRoute: '/sign-in',
    signUpRoute: '/sign-up',
    signOutRoute: '/sign-in',
    postSignInRoute: '/onboarding',
  });
});

test('Social Media Manager binds authentication forms and sign-out actions', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  expect(manifest.dataBindings?.['sign-in-form']?.events?.submit?.[0]?.target).toMatchObject({
    capability: 'auth.signIn',
  });
  expect(manifest.dataBindings?.['sign-up-form']?.events?.submit?.[0]?.target).toMatchObject({
    capability: 'auth.signUp',
  });
});

test('Social Media Manager signs out from its workspace header', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  expect(
    manifest.dataBindings?.['social-manager-sign-out']?.events?.press?.[0]?.target,
  ).toMatchObject({ capability: 'auth.signOut' });
  const { calendar } = manifest.screens;
  expect(JSON.stringify(calendar?.root)).toContain('social-manager-sign-out');
});

test('Social Media Manager inventories every bundled runtime image with a supported asset role', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const assets = manifest.media?.assets;
  if (assets === undefined) throw new Error('Missing Social Media Manager media assets.');

  for (const asset of designAssetBundle.assets) {
    expect(asset.role === 'icon' || asset.role === 'image').toBe(true);
    expect(assets[asset.mediaId]).toMatchObject({
      id: asset.mediaId,
      kind: 'image',
      contentType: asset.contentType,
      source: { kind: 'bundled', path: asset.targetPath },
    });
  }
  expect(
    designAssetBundle.assets.find(({ mediaId }) => mediaId === 'social-manager-hero'),
  ).toMatchObject({
    role: 'image',
  });
});

test('Social Media Manager uses one owner-backed workspace shell with valid Navigator icons', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const routes = manifest.navigator.routes[1]?.navigator?.routes ?? [];

  expect(routes.map(({ icon, name }) => ({ icon, name }))).toEqual([
    { icon: { name: 'calendar-outline', provider: 'Ionicons' }, name: 'calendar' },
    { icon: { name: 'layers-outline', provider: 'Ionicons' }, name: 'content' },
    { icon: { name: 'shield-checkmark-outline', provider: 'Ionicons' }, name: 'approvals' },
    { icon: { name: 'share-social-outline', provider: 'Ionicons' }, name: 'channels' },
    { icon: { name: 'image-outline', provider: 'Ionicons' }, name: 'library' },
    { icon: { name: 'bar-chart-outline', provider: 'Ionicons' }, name: 'insights' },
    { icon: { name: 'ellipsis-horizontal', provider: 'Ionicons' }, name: 'more' },
  ]);
  expectWorkspaceHeaders(manifest);
  for (const screen of workspaceScreens(manifest)) {
    if (screen === undefined) throw new Error('Missing Social Media Manager workspace screen.');
    expectOwnerLayoutProps(screen.root);
  }
  expectMoreChildBackNavigation(manifest);
  expectMoreHeader(manifest);
  expectMoreDestinations(manifest);
  expectCalendarNewPostAction(manifest);
  expect(JSON.stringify(manifest)).not.toContain('ankhorage/flow');
});

test('Social Media Manager keeps advanced automation explicitly blocked on the published Flow owner API', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { automation } = manifest.screens;
  if (automation === undefined) throw new Error('Missing Social Media Manager automation screen.');

  expect(JSON.stringify(automation)).toContain('@ankhorage/zora/flow');
  expect(JSON.stringify(automation)).toContain('FlowCanvas unavailable');
  expect(JSON.stringify(manifest)).not.toContain('published successfully');
});
