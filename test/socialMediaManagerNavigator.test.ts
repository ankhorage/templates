import { expect, test } from 'bun:test';

import { resolveTemplate } from '../src/index';

test('Social Media Manager uses Navigator’s approved responsive plum sidebar appearance', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();

  expect(manifest.navigator.routes[1]?.navigator).toMatchObject({
    presentation: 'responsive',
    responsive: { compact: 'bottom', medium: 'rail', expanded: 'sidebar' },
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
      branding: { logo: { mediaId: 'social-manager-flow-mark' }, label: 'ankhorage/flow' },
    },
  });
  expect(manifest.media?.assets['social-manager-flow-mark']).toMatchObject({
    contentType: 'image/svg+xml',
    source: { kind: 'bundled', path: 'assets/images/svg/social-manager-flow-mark.svg' },
  });
});

test('Social Media Manager keeps advanced automation explicitly blocked on the published Flow owner API', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { automation } = manifest.screens;
  if (automation === undefined) throw new Error('Missing Social Media Manager automation screen.');

  expect(JSON.stringify(automation)).toContain('@ankhorage/zora/flow');
  expect(JSON.stringify(automation)).toContain('FlowCanvas unavailable');
  expect(JSON.stringify(manifest)).not.toContain('published successfully');
});
