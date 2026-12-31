import {
  DEFAULT_AUTH_FLOW,
  type AppManifest,
  type ComponentDataBindingRegistry,
} from '@ankhorage/contracts';
import type { InfraAuthSpec } from '@ankhorage/contracts/infra';
import { createZefixPublicRestApi } from '@ankhorage/data-sources';

import createAcquisitionCompanyScreen from './createAcquisitionCompanyScreen.js';
import createAcquisitionDatabase from './createAcquisitionDatabase.js';
import createAcquisitionLindasApi from './createAcquisitionLindasApi.js';
import createAcquisitionListScreen from './createAcquisitionListScreen.js';
import createAcquisitionMasterDetailStack from './createAcquisitionMasterDetailStack.js';
import createAcquisitionSearchScreen from './createAcquisitionSearchScreen.js';
import { createHeadingNode } from '../../../../internal/createHeadingNode.js';
import { createTextNode } from '../../../../internal/createTextNode.js';

/*** Create the provider-neutral sign-in and profile policy; every environment owns its own copy and there is no public sign-up. */
function createAcquisitionAuth() {
  return {
    provider: 'neon',
    scope: 'global',
    flow: {
      signInRoute: DEFAULT_AUTH_FLOW.signInRoute,
      signOutRoute: DEFAULT_AUTH_FLOW.signInRoute,
      forgotPasswordRoute: DEFAULT_AUTH_FLOW.forgotPasswordRoute,
      postSignInRoute: DEFAULT_AUTH_FLOW.postSignInRoute,
      unauthorizedRoute: DEFAULT_AUTH_FLOW.unauthorizedRoute,
    },
    signIn: { identifiers: ['email'] },
    profile: { fields: ['email', 'firstName', 'lastName'] },
  } as const satisfies InfraAuthSpec;
}

/*** Select one Neon branch database; each environment owns separate data and Neon Auth state. */
function neonDatabase(branch: 'development' | 'production') {
  return {
    provider: 'neon',
    project: {
      name: 'acquisition',
      regionId: 'aws-eu-central-1',
      credentials: { source: 'control-plane', name: 'neon' },
    },
    branch: { name: branch },
    database: { name: 'acquisition' },
  } as const;
}

/*** Return the one portable, draft-stage Acquisition app manifest. */
export default function createAppManifest(): AppManifest {
  return structuredClone(manifest);
}

const database = createAcquisitionDatabase();
const acquisitionList = createAcquisitionListScreen();
const companySearch = createAcquisitionSearchScreen();
const companyDetail = createAcquisitionCompanyScreen();

/*** Authenticate with the SignInForm values, then continue to the configured post-sign-in route only after success. */
const SIGN_IN_RESULT_SLOT = 'acquisition.auth.signIn';
const signInBinding: ComponentDataBindingRegistry[string] = {
  componentId: 'sign-in-form',
  componentType: 'SignInForm',
  events: {
    submit: [
      {
        target: {
          capability: 'auth.signIn',
          input: {
            identifier: {
              kind: 'object',
              fields: {
                kind: { capability: 'signInForm.submit', path: 'payload.identifierKind' },
                value: { capability: 'signInForm.submit', path: 'payload.identifier' },
              },
            },
            password: { capability: 'signInForm.submit', path: 'payload.secret' },
          },
          result: SIGN_IN_RESULT_SLOT,
        },
      },
      {
        target: {
          capability: 'navigator.navigate',
          input: { route: { kind: 'literal', value: DEFAULT_AUTH_FLOW.postSignInRoute } },
        },
        when: {
          source: { capability: 'auth.signIn', result: SIGN_IN_RESULT_SLOT },
          operator: 'exists',
        },
      },
    ],
  },
};

const bindings: ComponentDataBindingRegistry = { 'sign-in-form': signInBinding };

const manifest = {
  metadata: {
    name: 'Acquisition',
    slug: 'acquisition',
    version: '1.0.0',
    category: 'business_productivity',
    themeId: 'acquisition',
  },
  themes: {
    acquisition: {
      id: 'acquisition',
      name: 'Acquisition',
      light: { primaryColor: '#7C3AED', harmony: 'analogous' },
      dark: { primaryColor: '#A78BFA', harmony: 'analogous' },
      colors: {
        definitions: {
          'sidebar-light': '#23194B',
          'sidebar-dark': '#1B1145',
          'sidebar-text': '#F8F7FF',
          'sidebar-selected-light': '#8442E6',
          'sidebar-selected-dark': '#A855F7',
        },
        mapping: { light: { strategy: 'generated' }, dark: { strategy: 'generated' } },
      },
      navigation: {
        light: {
          background: { color: 'sidebar-light', step: 500 },
          foreground: { color: 'sidebar-text', step: 500 },
          divider: { color: 'sidebar-text', step: 500, alpha: 0.18 },
          selected: { color: 'sidebar-selected-light', step: 500 },
          hover: { color: 'sidebar-text', step: 500, alpha: 0.14 },
          pressed: { color: 'sidebar-text', step: 500, alpha: 0.22 },
          disabled: { color: 'sidebar-text', step: 500, alpha: 0.42 },
          focus: { color: 'sidebar-selected-light', step: 500 },
        },
        dark: {
          background: { color: 'sidebar-dark', step: 500 },
          foreground: { color: 'sidebar-text', step: 500 },
          divider: { color: 'sidebar-text', step: 500, alpha: 0.18 },
          selected: { color: 'sidebar-selected-dark', step: 500 },
          hover: { color: 'sidebar-text', step: 500, alpha: 0.14 },
          pressed: { color: 'sidebar-text', step: 500, alpha: 0.22 },
          disabled: { color: 'sidebar-text', step: 500, alpha: 0.42 },
          focus: { color: 'sidebar-selected-dark', step: 500 },
        },
      },
      tokens: {
        spacing: { none: 0, xs: 4, s: 8, m: 16, l: 24, xl: 32, xxl: 48 },
        radii: { none: 0, s: 8, m: 16, l: 24, full: 9999 },
      },
    },
  },
  activeThemeId: 'acquisition',
  activeThemeMode: 'light',
  settings: { localization: { defaultLocale: 'en', locales: ['en'] } },
  state: { provider: 'legend', persistence: false },
  infra: {
    environments: {
      local: {
        deployment: {
          compute: { provider: 'local' },
          runtime: { provider: 'minikube' },
        },
        // Development uses its own Neon branch database and Neon Auth environment; Zefix results are never persisted.
        database: {
          ...neonDatabase('development'),
          // Infra provisions the declared collections through this development-only reference.
          connection: {
            credentials: { source: 'control-plane', name: 'neon-database-url-development' },
          },
        },
        auth: createAcquisitionAuth(),
      },
      // Compute-free Cloudflare Workers hosting; Neon owns PostgreSQL and Auth. Secret values are
      // control-plane credential references only and never appear in the manifest.
      production: {
        deployment: {
          runtime: {
            provider: 'workers',
            credentials: { source: 'control-plane', name: 'cloudflare' },
            compatibilityDate: '2026-11-01',
            domain: 'acquisition.ankhorage.com',
            assets: { directory: 'dist/web' },
            apiRoutes: ['/api/*'],
            secrets: {
              DATABASE_URL: { source: 'control-plane', name: 'neon-database-url' },
              ZEFIX_CREDENTIALS: { source: 'control-plane', name: 'zefix-credentials' },
              ANKH_AUTH_ALLOWED_SUBJECTS: {
                source: 'control-plane',
                name: 'acquisition-allowed-subjects',
              },
            },
          },
        },
        database: neonDatabase('production'),
        auth: createAcquisitionAuth(),
        // Paced budget for the external APIs, shared by all allowed users and kept per API.
        requestBudget: { limit: 30, windowMs: 60_000, minIntervalMs: 2_000, timeoutMs: 15_000 },
      },
    },
    modules: {},
    apis: {
      'lindas-zefix': createAcquisitionLindasApi(),
      zefix: createZefixPublicRestApi(),
      [database.api.id]: database.api,
    },
  },
  dataSources: database.dataSources,
  media: {
    assets: {
      'acquisition-target': {
        id: 'acquisition-target',
        name: 'Acquisition target mark',
        kind: 'image',
        source: { kind: 'bundled', path: 'assets/images/svg/acquisition-target.svg' },
        contentType: 'image/svg+xml',
      },
      'company-placeholder': {
        id: 'company-placeholder',
        name: 'Neutral company placeholder',
        kind: 'image',
        source: { kind: 'bundled', path: 'assets/images/svg/company-placeholder.svg' },
        contentType: 'image/svg+xml',
      },
      'acquisition-sidebar-wave': {
        id: 'acquisition-sidebar-wave',
        name: 'Violet sidebar waves',
        kind: 'image',
        source: { kind: 'bundled', path: 'assets/images/svg/acquisition-sidebar-wave.svg' },
        contentType: 'image/svg+xml',
      },
    },
  },
  navigator: {
    type: 'stack',
    implementation: 'native',
    options: { headerShown: false },
    initialRouteName: '(workspace)',
    routes: [
      {
        name: DEFAULT_AUTH_FLOW.signInRoute,
        path: `/${DEFAULT_AUTH_FLOW.signInRoute}`,
        label: 'Sign in',
        screenId: 'sign-in',
      },
      {
        name: '(workspace)',
        guards: ['authenticated'],
        navigator: {
          type: 'tabs',
          implementation: 'headless',
          presentation: 'responsive',
          responsive: { compact: 'bottom', medium: 'rail', expanded: 'sidebar' },
          appearance: {
            background: { themeRole: 'navigation.background' },
            foreground: { themeRole: 'navigation.foreground' },
            divider: { themeRole: 'navigation.divider' },
            branding: { logo: { mediaId: 'acquisition-target' }, label: 'Acquisition' },
            sidebarBackground: { mediaId: 'acquisition-sidebar-wave' },
            interaction: {
              selected: { themeRole: 'navigation.selected' },
              hover: { themeRole: 'navigation.hover' },
              pressed: { themeRole: 'navigation.pressed' },
              disabled: { themeRole: 'navigation.disabled' },
              focus: { themeRole: 'navigation.focus' },
            },
          },
          initialRouteName: 'acquisition',
          routes: [
            {
              name: 'acquisition',
              path: '/',
              label: 'Companies',
              icon: { name: 'business' },
              expoRouterPath: '(companies)',
              navigator: createAcquisitionMasterDetailStack({
                masterRouteName: 'companies',
                masterPath: '/',
                masterScreenId: 'acquisition',
                detailRouteName: 'company',
                detailPath: '/companies/:uid',
                detailExpoRouterPath: 'companies/[uid]',
                detailScreenId: 'acquisition-company',
              }),
            },
            {
              name: 'acquisition-list',
              path: '/list',
              label: 'Acquisition list',
              icon: { name: 'list' },
              expoRouterPath: 'list',
              navigator: createAcquisitionMasterDetailStack({
                masterRouteName: 'list-companies',
                masterPath: '/list',
                masterScreenId: 'acquisition-list',
                detailRouteName: 'list-company',
                detailPath: '/list/:uid',
                detailExpoRouterPath: '[uid]',
                detailScreenId: 'acquisition-list-company',
              }),
            },
          ],
        },
      },
    ],
  },
  screens: {
    'sign-in': {
      id: 'sign-in',
      name: 'Sign in',
      title: 'Sign in',
      description: 'Sign in to Acquisition. Accounts are created by an administrator.',
      root: {
        id: 'sign-in-root',
        type: 'Screen',
        props: { width: 'default', scroll: true },
        children: [
          createHeadingNode('sign-in-title', 'Sign in', 1),
          {
            id: 'sign-in-form',
            type: 'SignInForm',
            props: {
              identifiers: ['email'],
              identifierLabel: 'Email',
              secretLabel: 'Password',
              submitLabel: 'Sign in',
            },
          },
        ],
      },
    },
    acquisition: companySearch.screen,
    'acquisition-company': companyDetail.screen,
    'acquisition-list': acquisitionList.screen,
    'acquisition-list-company': acquisitionList.companyScreen,
  },
  dataBindings: {
    ...bindings,
    ...companySearch.bindings,
    ...companyDetail.bindings,
    ...acquisitionList.bindings,
  },
} satisfies AppManifest;
