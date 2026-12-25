import type { AppManifest } from '@ankhorage/contracts';
import { createValidatedManifest } from '../../../../internal/createValidatedManifest.js';

/*** Return the complete portable ZORA manifest for a generic application starter. */
export default function createAppManifest(): AppManifest {
  return createValidatedManifest(manifest);
}

const manifest: AppManifest = {
  metadata: {
    name: 'Minimal Application',
    slug: 'minimal-application',
    version: '1.0.0',
    category: 'utilities_tools',
    themeId: 'minimal-application',
  },
  themes: {
    'minimal-application': {
      id: 'minimal-application',
      name: 'Minimal Application',
      light: { primaryColor: '#2563EB', harmony: 'analogous' },
      dark: { primaryColor: '#2563EB', harmony: 'analogous' },
    },
  },
  activeThemeId: 'minimal-application',
  activeThemeMode: 'light',
  settings: { localization: { defaultLocale: 'en', locales: ['en'] } },
  infra: {
    environments: {
      local: {
        deployment: {
          compute: { provider: 'local' },
          runtime: { provider: 'minikube' },
        },
      },
    },
    modules: {},
  },
  navigator: {
    type: 'stack',
    implementation: 'native',
    options: { headerShown: false },
    initialRouteName: 'home',
    routes: [{ name: 'home', path: '/', screenId: 'home' }],
  },
  screens: {
    home: {
      id: 'home',
      name: 'Home',
      title: 'Your application is ready',
      description: 'A minimal ZORA screen ready for application-specific content.',
      root: {
        id: 'minimal-application-home-root',
        type: 'Screen',
        props: { width: 'default', scroll: true },
        children: [
          {
            id: 'minimal-application-home-title',
            type: 'Heading',
            props: { text: 'Your application is ready', level: 1, size: 'h1' },
          },
          {
            id: 'minimal-application-home-copy',
            type: 'Text',
            props: { text: 'Start building from this screen.', variant: 'body' },
          },
        ],
      },
    },
  },
};
