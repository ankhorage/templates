import { expect, test } from 'bun:test';

import { isAppManifest } from '@ankhorage/contracts';

import { resolveTemplate } from '../src/index';

test('Acquisition maps navigation roles to canonical swatches in both modes', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const theme = manifest.themes.acquisition;
  const workspace = manifest.navigator.routes.find((route) => route.name === '(workspace)');

  expect(theme?.colors?.mapping).toEqual({
    light: { strategy: 'generated' },
    dark: { strategy: 'generated' },
  });
  expect(theme?.navigation?.light).toMatchObject({
    background: { color: 'sidebar-light', step: 500 },
    foreground: { color: 'sidebar-text', step: 500 },
    selected: { color: 'sidebar-selected-light', step: 500 },
  });
  expect(theme?.navigation?.dark).toMatchObject({
    background: { color: 'sidebar-dark', step: 500 },
    foreground: { color: 'sidebar-text', step: 500 },
    selected: { color: 'sidebar-selected-dark', step: 500 },
  });
  expect(Object.keys(theme?.navigation?.light ?? {}).sort()).toEqual(
    Object.keys(theme?.navigation?.dark ?? {}).sort(),
  );
  expect(workspace?.navigator).toHaveProperty('appearance.sidebarBackground', {
    mediaId: 'acquisition-sidebar-wave',
  });
  expect(isAppManifest(JSON.parse(JSON.stringify(manifest)))).toBe(true);
});
