import { expect, test } from 'bun:test';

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
  expect(
    routes
      .filter((route) => route.showInPrimaryNavigation === false)
      .map((route) => [route.name, route.primaryNavigation?.activeRouteName]),
  ).toEqual([
    ['events', 'data'],
    ['campaigns', 'more'],
    ['results', 'data'],
  ]);
});
