import { expect, test } from 'bun:test';

import { createNavigatorPlan } from '@ankhorage/navigator';

import { resolveTemplate } from '../src/index.js';

/** Resolve the workspace navigation plan at one responsive width. */
function workspaceTabs(responsiveSize: 'compact' | 'expanded') {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const plan = createNavigatorPlan(manifest.navigator, {
    platform: 'web',
    responsiveSize,
    expoRouterVersion: '57.0.18',
  });

  return plan.root.routes.find(({ name }) => name === '(workspace)')?.navigator?.tabs;
}

test('Acquisition delegates responsive workspace navigation to Navigator without a permanent screen sidebar', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const workspace = manifest.navigator.routes.find(({ name }) => name === '(workspace)')?.navigator;

  expect(workspace).toMatchObject({
    type: 'tabs',
    implementation: 'headless',
    presentation: 'responsive',
    responsive: { compact: 'bottom', expanded: 'sidebar', medium: 'rail' },
    appearance: { branding: { logo: { mediaId: 'acquisition-flow-mark' } } },
  });
  expect(JSON.stringify(manifest.screens.acquisition)).not.toContain('acquisition-sidebar');
  expect(JSON.stringify(manifest.screens.acquisition)).toContain('acquisition-master-detail');
  expect(workspaceTabs('compact')).toMatchObject({ presentation: 'bottom' });
  expect(workspaceTabs('expanded')).toMatchObject({ presentation: 'sidebar' });
});
