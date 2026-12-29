import { expect, test } from 'bun:test';

import { createNavigatorPlan, generateNavigator, getNavigatorCatalog } from '@ankhorage/navigator';

import { resolveTemplate } from '../src/index';

test('Urban Water Monitor uses approved branding and one adaptive navigation shell', () => {
  const manifest = resolveTemplate(
    'business_productivity',
    'urban-water-monitor',
  ).createAppManifest();
  const shell = manifest.navigator.routes[0]?.navigator;
  expect(shell).toMatchObject({
    type: 'tabs',
    implementation: 'headless',
    presentation: 'responsive',
    responsive: { compact: 'bottom', expanded: 'sidebar', medium: 'rail' },
    appearance: {
      branding: { logo: { mediaId: 'uwm-brand-logo' } },
      background: { themeRole: 'navigation.background' },
      foreground: { themeRole: 'navigation.foreground' },
    },
  });
  expect(manifest.themes['urban-water-monitor']).toMatchObject({
    light: { primaryColor: '#0b78a3' },
    dark: { primaryColor: '#13a8b7' },
  });
  const assets = manifest.media?.assets;
  expect(assets?.['uwm-brand-logo']?.source).toMatchObject({ kind: 'bundled' });
  expect(assets?.['uwm-brand-mark']?.source).toMatchObject({ kind: 'bundled' });
  expect(assets?.['uwm-app-icon']?.source).toMatchObject({ kind: 'bundled' });
  const routes = shell?.routes ?? [];
  expect(routes.filter((route) => route.showInPrimaryNavigation !== false)).toHaveLength(5);
  expect(routes.find((route) => route.path === '/profile')).toMatchObject({
    name: 'profile',
    screenId: 'profile',
  });
  expect(routes.find((route) => route.path === '/activity')).toMatchObject({
    name: 'activity',
    screenId: 'activity',
    showInPrimaryNavigation: false,
    primaryNavigation: { activeRouteName: 'dashboard' },
  });
  expect(manifest.navigator.routes.filter((route) => route.path === '/activity')).toHaveLength(0);
  expect(
    routes
      .filter((route) => route.showInPrimaryNavigation === false)
      .map((route) => [route.name, route.primaryNavigation?.activeRouteName]),
  ).toEqual([
    ['activity', 'dashboard'],
    ['events', 'data'],
    ['campaigns', 'profile'],
    ['results', 'data'],
  ]);
});

test('Urban Water Monitor generates More and Activity inside the adaptive tabs', () => {
  const manifest = resolveTemplate(
    'business_productivity',
    'urban-water-monitor',
  ).createAppManifest();
  const expoRouterRange = getNavigatorCatalog()
    .capabilities.flatMap((item) => item.dependencies)
    .find((dependency) => dependency.packageName === 'expo-router')?.versionRange;
  const expoRouterVersion = expoRouterRange?.match(/\d+\.\d+\.\d+/u)?.[0];
  if (!expoRouterVersion) throw new Error('Navigator must declare an Expo Router version.');
  const plan = createNavigatorPlan(manifest.navigator, {
    platform: 'web',
    responsiveSize: 'expanded',
    expoRouterVersion,
  });
  const result = generateNavigator(plan, {
    screens: Object.fromEntries(
      Object.keys(manifest.screens).map((screenId) => [
        screenId,
        { module: `@/screens/${screenId}`, exportName: 'default' },
      ]),
    ),
    guards: {},
    iconSourceResolver: { exportName: 'resolveIconSource', module: '@/media' },
    brandingMediaResolver: { exportName: 'resolveBrandingMedia', module: '@/media' },
    themeRoleResolver: { exportName: 'resolveThemeRole', module: '@/theme' },
  });
  const paths = result.files.map((file) => file.path);
  expect(result.diagnostics).toEqual([]);
  expect(paths).toContain('src/app/(tabs)/profile.tsx');
  expect(paths).toContain('src/app/(tabs)/activity.tsx');
  expect(paths).not.toContain('src/app/activity.tsx');
  for (const route of ['events', 'campaigns', 'data', 'catchments']) {
    expect(paths.some((path) => path.endsWith(`/${route}.tsx`))).toBe(true);
  }
});

test('Urban Water Monitor materializes More and dataset destinations at their navigation paths', () => {
  const manifest = resolveTemplate(
    'business_productivity',
    'urban-water-monitor',
  ).createAppManifest();
  const expoRouterRange = getNavigatorCatalog()
    .capabilities.flatMap((item) => item.dependencies)
    .find((dependency) => dependency.packageName === 'expo-router')?.versionRange;
  const expoRouterVersion = expoRouterRange?.match(/\d+\.\d+\.\d+/u)?.[0];
  if (!expoRouterVersion) throw new Error('Navigator must declare an Expo Router version.');
  const plan = createNavigatorPlan(manifest.navigator, {
    platform: 'web',
    responsiveSize: 'expanded',
    expoRouterVersion,
  });
  const result = generateNavigator(plan, {
    screens: Object.fromEntries(
      Object.keys(manifest.screens).map((screenId) => [
        screenId,
        { module: `@/screens/${screenId}`, exportName: 'default' },
      ]),
    ),
    guards: {},
    iconSourceResolver: { exportName: 'resolveIconSource', module: '@/media' },
    brandingMediaResolver: { exportName: 'resolveBrandingMedia', module: '@/media' },
    themeRoleResolver: { exportName: 'resolveThemeRole', module: '@/theme' },
  });
  const paths = result.files.map((file) => file.path);

  expect(result.diagnostics).toEqual([]);
  for (const route of [
    'profile/project-access',
    'profile/reports',
    'profile/locations',
    'profile/notifications',
    'profile/preferences',
    'profile/help',
    'profile/about',
    'data/official',
    ...['values', 'export', 'sharing', 'metadata'].map((page) => `data/${page}`),
    ...['map/radar', 'monitoring'],
    'science',
  ]) {
    expect(paths).toContain(`src/app/${route}.tsx`);
  }
  for (const route of manifest.navigator.routes.filter(({ path }) =>
    ['/data/official/', '/monitoring/', '/science/'].some((prefix) => path?.startsWith(prefix)),
  )) {
    expect(paths).toContain(`src/app/${route.path?.slice(1)}.tsx`);
  }
});
