import type { AppCategory, AppManifest, ThemeConfig } from '@ankhorage/contracts';

import { BASE_INFRA, BASE_SETTINGS } from '../internal/defaults.js';

import { type AppManifestWithSplashScreen, createSplashScreen } from './splash-screen.js';

interface ManifestShellSeed {
  appName: string;
  category: AppCategory;
  slug: string;
}

export function createManifestShell(args: {
  navigator: AppManifest['navigator'];
  screens: AppManifest['screens'];
  seed: ManifestShellSeed;
  theme: ThemeConfig;
  version: string;
}): AppManifestWithSplashScreen {
  return {
    metadata: {
      name: args.seed.appName,
      slug: args.seed.slug,
      version: args.version,
      category: args.seed.category,
      themeId: args.theme.id,
    },
    themes: Object.fromEntries([[args.theme.id, args.theme]]),
    activeThemeId: args.theme.id,
    splashScreen: createSplashScreen(args.theme),
    infra: structuredClone(BASE_INFRA),
    settings: structuredClone(BASE_SETTINGS),
    navigator: args.navigator,
    screens: args.screens,
  };
}
