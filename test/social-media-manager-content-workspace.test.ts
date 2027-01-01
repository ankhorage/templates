import { expect, test } from 'bun:test';

import { composeSourceOver, getContrastRatio, parseHexColorOrThrow } from '@ankhorage/color-theory';
import type { UiNode } from '@ankhorage/contracts';
import { compileZoraTheme, resolveZoraThemeSwatchPaint } from '@ankhorage/zora/theme';

import { resolveTemplate } from '../src/index';

/*** Find a Content Hub node by its stable manifest identity. */
function findNode(node: UiNode, id: string): UiNode | undefined {
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const match = findNode(child, id);
    if (match !== undefined) return match;
  }
  return undefined;
}

test('Social Media Manager composes the Content Hub from the authoritative owner projection', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { content } = manifest.screens;
  if (content === undefined) throw new Error('Missing Social Media Manager content screen.');

  expect(content.dataLoaders).toContainEqual({
    capability: 'api.social-manager.projects.social.content.list',
    result: 'social-manager.projects.social.content.list',
    enrich: {
      path: '',
      item: {
        capability: 'api.social-manager.projects.social.media.content',
        input: { mediaId: { capability: 'runtime.repeat.item', path: 'mediaIds.0' } },
        result: 'media',
      },
    },
  });
  expect(findNode(content.root, 'content-master-detail')).toMatchObject({ type: 'View' });
  expect(findNode(content.root, 'content-overview-pane')).toMatchObject({ type: 'View' });
  expect(findNode(content.root, 'content-editor-pane')).toMatchObject({ type: 'View' });
  expect(findNode(content.root, 'content-library-card')).toMatchObject({
    type: 'Card',
    props: { tone: 'subtle' },
  });
  expect(findNode(content.root, 'content-draft-table')).toMatchObject({
    type: 'DataTable',
    props: { rowKey: 'id' },
  });
  const table = JSON.stringify(findNode(content.root, 'content-draft-table'));
  expect(table).toContain('"kind":"image"');
  expect(table).toContain('"header":"Channel"');
  expect(table).toContain('"header":"Planned date & time"');
  expect(findNode(content.root, 'content-back-to-list-wide')).toMatchObject({ type: 'View' });
  expect(findNode(content.root, 'composer-preview')?.type).toBe('PostCard');
  const bindings = JSON.stringify(manifest.dataBindings?.['content-draft-table']);
  expect(bindings).toContain('projects.social.drafts.read');
  expect(bindings).toContain('draft.revision');
  expect(bindings).toContain('content.activePane');
});

test('Social Media Manager uses the semantic blue action theme and an edge-to-edge onboarding shell', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { onboarding } = manifest.screens;
  if (onboarding === undefined) throw new Error('Missing Social Media Manager onboarding screen.');

  expect(manifest.themes['studio-social']).toMatchObject({
    light: { harmony: 'analogous', primaryColor: '#2563EB' },
    dark: { harmony: 'analogous', primaryColor: '#2563EB' },
    recipes: {
      components: {
        Button: { color: 'primary', size: 'm', variant: 'solid' },
        Card: { compact: true, radius: 'l' },
      },
    },
    tokens: { typography: { headings: { '1': { lineHeight: 40, size: 32 } } } },
  });
  expect(findNode(onboarding.root, 'onboarding-workspace-header')).toMatchObject({
    type: 'AppBar',
  });
  expect(findNode(onboarding.root, 'onboarding-connect-provider')).toMatchObject({
    type: 'Button',
    props: { color: 'primary', variant: 'solid' },
  });
  const { channels } = manifest.screens;
  if (channels === undefined) throw new Error('Missing Channels screen.');
  expect(findNode(channels.root, 'channels-connect')).toMatchObject({
    type: 'Button',
    props: { color: 'primary', variant: 'solid' },
  });
});

test('Social Media Manager compiles readable action, navigation and default header foregrounds in both modes', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
  const { 'studio-social': theme } = manifest.themes;
  if (!theme) throw new Error('Missing Social Media Manager theme.');
  const compiled = compileZoraTheme(theme);

  expect(compiled.diagnostics).toEqual([]);
  expect(theme.recipes?.components?.Heading?.color).toBeUndefined();
  expect(theme.recipes?.components?.Text?.color).toBeUndefined();
  expectCompiledMode(compiled, 'light');
  expectCompiledMode(compiled, 'dark');
});

/*** Verify owner-resolved content and action colors for one theme mode. */
function expectCompiledMode(
  compiled: ReturnType<typeof compileZoraTheme>,
  mode: 'dark' | 'light',
): void {
  const { themeConfig } = compiled;
  const { semantics } = (mode === 'light' ? compiled.light : compiled.dark).surfaceTheme;
  const mapping =
    mode === 'light' ? themeConfig.colors?.mapping.light : themeConfig.colors?.mapping.dark;
  expect(mapping).toEqual({
    strategy: 'manual',
    roles: { secondary: { color: 'studio-violet', step: 500 } },
  });
  expect(semantics.secondary.base).toBe('#6D28D9');
  const { primary } = semantics.action;
  expect(primary.base).not.toBe(semantics.secondary.base);
  expect(contrast(primary.base, primary.onSolidText)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(semantics.surface.default, semantics.content.default)).toBeGreaterThanOrEqual(
    4.5,
  );
  expect(contrast(semantics.surface.default, semantics.content.muted)).toBeGreaterThanOrEqual(4.5);
  expectNavigationPaints(compiled, mode);
}

/*** Verify the selected and focused row contrast against the navigation surface. */
function expectNavigationPaints(
  compiled: ReturnType<typeof compileZoraTheme>,
  mode: 'dark' | 'light',
): void {
  const { themeConfig } = compiled;
  const navigation =
    mode === 'light' ? themeConfig.navigation?.light : themeConfig.navigation?.dark;
  if (
    !navigation?.background ||
    !navigation.foreground ||
    !navigation.selected ||
    !navigation.focus
  ) {
    throw new Error(`Missing explicit ${mode} navigation roles.`);
  }
  expect(navigation.background).toEqual({
    color: 'studio-violet',
    step: mode === 'light' ? 800 : 900,
  });
  const background = resolveZoraThemeSwatchPaint(compiled, mode, navigation.background);
  const foreground = resolveZoraThemeSwatchPaint(compiled, mode, navigation.foreground);
  const selected = composeSourceOver(
    parseHexColorOrThrow(
      resolveZoraThemeSwatchPaint(compiled, mode, {
        color: navigation.selected.color,
        step: navigation.selected.step,
      }),
    ),
    navigation.selected.alpha ?? 1,
    parseHexColorOrThrow(background),
  );
  const focus = resolveZoraThemeSwatchPaint(compiled, mode, navigation.focus);
  expect(contrast(background, foreground)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(selected, foreground)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(background, selected)).toBeGreaterThanOrEqual(3);
  expect(contrast(background, focus)).toBeGreaterThanOrEqual(3);
}

/*** Measure an effective owner-resolved foreground/background pair. */
function contrast(background: string, foreground: string): number {
  return getContrastRatio(parseHexColorOrThrow(background), parseHexColorOrThrow(foreground));
}

test('Social Media Manager uses released reference-specific workspace surfaces', () => {
  const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();

  expect(
    findNode(manifest.screens.analytics?.root ?? { id: '', type: '' }, 'analytics-workspace')
      ?.props,
  ).toMatchObject({ p: 'm' });
  expect(
    findNode(manifest.screens.library?.root ?? { id: '', type: '' }, 'library-workspace')?.props,
  ).toMatchObject({ p: 'm' });
  expect(
    findNode(manifest.screens.approvals?.root ?? { id: '', type: '' }, 'approvals-master-detail')
      ?.props,
  ).toMatchObject({ masterWidth: 60 });
});
