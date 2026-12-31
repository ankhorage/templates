import type { AppManifest, ComponentDataBindingRegistry } from '@ankhorage/contracts';
import type { AuthFlowConfig } from '@ankhorage/contracts/auth';

import { BASE_INFRA } from '../../../../internal/defaults.js';
import { createValidatedManifest } from '../../../../internal/createValidatedManifest.js';
import createDataExchangeFeature from './createDataExchangeFeature.js';
import { createUrbanWaterMonitorOfficialEnvironmentalDataSources } from './createOfficialEnvironmentalDataSources.js';
import createUrbanWaterMonitorDatabase from './createUrbanWaterMonitorDatabase.js';
import createUwmEventMonitoring from './event-monitoring/createUwmEventMonitoring.js';
import { createCampaignsFeature } from './features/createCampaignsFeature.js';
import { createAuthFeature } from './features/createAuthFeature.js';
import { createCaptureFeature } from './features/createCaptureFeature.js';
import { createCatchmentInfrastructureFeature } from './features/createCatchmentInfrastructureFeature.js';
import { createDashboardFeature } from './features/createDashboardFeature.js';
import { createEventsFeature } from './features/createEventsFeature.js';
import { createMapFeature } from './features/createMapFeature.js';
import { createMonitoringContextFeature } from './features/createMonitoringContextFeature.js';
import { createProfileFeature } from './features/createProfileFeature.js';
import { createRadarFeature } from './features/createRadarFeature.js';
import { createResultsFeature } from './features/createResultsFeature.js';
import { createSiteDetailFeature } from './features/createSiteDetailFeature.js';
import createScientificSamplingFeature from './features/scientific-sampling/createScientificSamplingFeature.js';
import { createOfficialSourcesFeature } from './features/official-sources/createOfficialSourcesFeature.js';
import createLaboratoryFeature from './laboratory/createLaboratoryFeature.js';

const PROJECTS_UWM_CAPABILITIES = [
  'projects.uwm.context.read',
  'projects.uwm.sources.retrieve',
  'projects.uwm.sources.record',
  'projects.uwm.nawa-trend.record',
  'projects.uwm.events.candidates',
  'projects.uwm.events.evidence',
  'projects.uwm.files.download',
  'projects.uwm.files.upload',
  'projects.uwm.lab.import',
  'projects.uwm.measurements.compare',
  'projects.uwm.radar.retrieve',
  'projects.uwm.radar.record',
  'projects.uwm.scenarios.calculate',
  'projects.uwm.scenarios.compare',
  'projects.uwm.effects.predict',
  'projects.uwm.effects.compare',
  'projects.uwm.effects.bgi.compare',
  'projects.uwm.scientific-metadata.exchange',
  'projects.uwm.scientific-metadata.import',
  'projects.uwm.science.export',
] as const;

const AUTH_FLOW = {
  signInRoute: 'sign-in',
  signOutRoute: 'sign-in',
  postSignInRoute: '/monitoring-context',
  unauthorizedRoute: 'sign-in',
} satisfies AuthFlowConfig;

/*** Return the complete portable Urban Water Monitor demonstration manifest. */
export default function createAppManifest(): AppManifest {
  return createValidatedManifest(manifest);
}

const dashboard = createDashboardFeature();
const map = createMapFeature();
const radar = createRadarFeature();
const siteDetails = createSiteDetailFeature();
const events = createEventsFeature();
const campaigns = createCampaignsFeature();
const capture = createCaptureFeature();
const results = createResultsFeature();
const auth = createAuthFeature(AUTH_FLOW);
const profile = createProfileFeature(AUTH_FLOW);
const monitoringContext = createMonitoringContextFeature();
const database = createUrbanWaterMonitorDatabase();
const officialEnvironmentalDataSources = createUrbanWaterMonitorOfficialEnvironmentalDataSources();
const dataExchange = createDataExchangeFeature();
const eventMonitoring = createUwmEventMonitoring();
const catchmentInfrastructure = createCatchmentInfrastructureFeature();
const scientificSampling = createScientificSamplingFeature();
const laboratory = createLaboratoryFeature();
const officialSources = createOfficialSourcesFeature();

const bindings: ComponentDataBindingRegistry = {
  ...dashboard.bindings,
  ...map.bindings,
  ...radar.bindings,
  ...siteDetails.bindings,
  ...events.bindings,
  ...campaigns.bindings,
  ...capture.bindings,
  ...results.bindings,
  ...profile.bindings,
  ...monitoringContext.bindings,
  ...auth.bindings,
  ...dataExchange.dataBindings,
  ...eventMonitoring.dataBindings,
  ...catchmentInfrastructure.bindings,
  ...scientificSampling.dataBindings,
  ...laboratory.dataBindings,
  ...officialSources.dataBindings,
};

/*** Register one bundled template image or SVG icon. */
function bundledAsset(id: string, name: string, path: string) {
  const contentType = path.endsWith('.svg')
    ? 'image/svg+xml'
    : path.endsWith('.png')
      ? 'image/png'
      : 'image/jpeg';
  return {
    id,
    name,
    kind: 'image' as const,
    contentType,
    source: { kind: 'bundled' as const, path },
  };
}

const PHOTOS = [
  'campaign-cleaner-rivers',
  'campaign-storm-drain',
  'campaign-plastic-free',
  'campaign-shoreline-survey',
  'event-clean-up',
  'event-workshop',
  'event-stormwater',
  'event-walk',
] as const;

const ICONS = [
  'reports',
  'pin',
  'calendar',
  'campaigns',
  'bell',
  'preferences',
  'help',
  'about',
  'chevron',
  'participants',
  'leaf',
  'drop',
  'sun',
  'warning',
  'sample',
  'dot',
] as const;

const MARKERS = ['drop', 'good', 'warning', 'neutral'].flatMap((marker) => [
  `marker-${marker}`,
  `marker-${marker}-selected`,
]);

const media = Object.fromEntries(
  [
    ...PHOTOS.map((name) => bundledAsset(`uwm-${name}`, name, `assets/images/${name}.jpg`)),
    ...MARKERS.map((name) => bundledAsset(`uwm-${name}`, name, `assets/images/${name}.png`)),
    ...ICONS.map((name) =>
      bundledAsset(`uwm-icon-${name}`, `${name} icon`, `assets/images/svg/${name}.svg`),
    ),
    ...['home', 'map', 'report', 'profile'].map((name) =>
      bundledAsset(`uwm-nav-${name}`, `${name} navigation icon`, `assets/images/svg/${name}.svg`),
    ),
    bundledAsset('uwm-brand-logo', 'Urban Water Monitor logo', 'assets/images/uwm-brand-logo.png'),
    bundledAsset('uwm-brand-mark', 'Urban Water Monitor mark', 'assets/images/uwm-brand-mark.png'),
    bundledAsset('uwm-app-icon', 'Urban Water Monitor app icon', 'assets/images/uwm-app-icon.png'),
  ].map((asset) => [asset.id, asset]),
);

const manifest = {
  metadata: {
    name: 'Urban Water Monitor',
    slug: 'urban-water-monitor',
    version: '1.0.0',
    category: 'business_productivity',
    themeId: 'urban-water-monitor',
  },
  themes: {
    'urban-water-monitor': {
      id: 'urban-water-monitor',
      name: 'Urban Water Monitor',
      light: { primaryColor: '#0b78a3', harmony: 'analogous' },
      dark: { primaryColor: '#13a8b7', harmony: 'analogous' },
      tokens: {
        spacing: { none: 0, xs: 4, s: 8, m: 16, l: 24, xl: 32, xxl: 48 },
        radii: { none: 0, s: 8, m: 16, l: 24, full: 9999 },
      },
    },
  },
  activeThemeId: 'urban-water-monitor',
  activeThemeMode: 'light',
  settings: { localization: { defaultLocale: 'en', locales: ['en'] } },
  state: { provider: 'legend', persistence: false },
  requires: {
    capabilities: PROJECTS_UWM_CAPABILITIES.map((capability) => ({
      capability,
      provider: { packageName: '@ankhorage/projects' },
    })),
  },
  infra: {
    ...structuredClone(BASE_INFRA),
    environments: {
      local: {
        ...structuredClone(BASE_INFRA.environments.local),
        auth: {
          provider: 'supabase',
          scope: 'global',
          flow: { ...AUTH_FLOW },
          signIn: { identifiers: ['email'] },
        },
        objectStorage: {
          provider: 'supabase',
          buckets: { media: true, 'uwm-report-evidence': true },
        },
      },
    },
    apis: {
      [database.api.id]: database.api,
      ...officialEnvironmentalDataSources.apis,
    },
  },
  dataSources: database.dataSources,
  media: {
    assets: {
      ...media,
    },
  },
  navigator: {
    type: 'stack',
    implementation: 'native',
    options: { headerShown: false },
    initialRouteName: '(tabs)',
    routes: [
      {
        name: '(tabs)',
        navigator: {
          type: 'tabs',
          implementation: 'headless',
          presentation: 'responsive',
          responsive: { compact: 'bottom', medium: 'rail', expanded: 'sidebar' },
          appearance: {
            background: { themeRole: 'navigation.background' },
            foreground: { themeRole: 'navigation.foreground' },
            divider: { themeRole: 'navigation.divider' },
            branding: { logo: { mediaId: 'uwm-brand-logo' } },
            interaction: {
              selected: { themeRole: 'navigation.selected' },
              hover: { themeRole: 'navigation.hover' },
              pressed: { themeRole: 'navigation.pressed' },
              disabled: { themeRole: 'navigation.disabled' },
              focus: { themeRole: 'navigation.focus' },
            },
          },
          initialRouteName: 'dashboard',
          routes: [
            {
              name: 'dashboard',
              path: '/',
              label: 'Home',
              screenId: 'dashboard',
              icon: { source: { mediaId: 'uwm-nav-home' } },
            },
            {
              name: 'map',
              path: '/map',
              label: 'Map',
              screenId: 'map',
              icon: { source: { mediaId: 'uwm-nav-map' } },
            },
            {
              name: 'capture',
              path: '/capture',
              label: 'Field',
              screenId: 'field-capture',
              icon: { source: { mediaId: 'uwm-nav-report' } },
            },
            {
              name: 'data',
              path: '/data',
              label: 'Data',
              screenId: 'data-sources',
              icon: { source: { mediaId: 'uwm-icon-reports' } },
            },
            {
              name: 'profile',
              path: '/profile',
              label: 'More',
              screenId: 'profile',
              icon: { source: { mediaId: 'uwm-nav-profile' } },
            },
            // Reachable first-class routes that keep the bottom navigation visible.
            ...dashboard.routes.map((route) => ({
              ...route,
              label: 'Recent Activity',
              showInPrimaryNavigation: false,
              primaryNavigation: { activeRouteName: 'dashboard' },
            })),
            {
              name: 'events',
              path: '/events',
              label: 'Events',
              screenId: 'events',
              showInPrimaryNavigation: false,
              primaryNavigation: { activeRouteName: 'data' },
            },
            {
              name: 'campaigns',
              path: '/campaigns',
              label: 'Campaigns',
              screenId: 'campaigns',
              showInPrimaryNavigation: false,
              primaryNavigation: { activeRouteName: 'profile' },
            },
            {
              name: 'results',
              path: '/results',
              label: 'Results',
              screenId: 'results',
              showInPrimaryNavigation: false,
              primaryNavigation: { activeRouteName: 'data' },
            },
          ],
        },
      },
      ...siteDetails.routes,
      ...radar.routes,
      ...events.routes,
      ...campaigns.routes,
      ...profile.routes,
      ...monitoringContext.routes,
      ...auth.routes,
      ...dataExchange.routes,
      ...eventMonitoring.routes,
      ...catchmentInfrastructure.routes,
      ...scientificSampling.routes,
      ...laboratory.routes,
      ...officialSources.routes,
      { name: 'capture-review', path: '/capture/review', screenId: 'capture-review' },
      { name: 'capture-confirmed', path: '/capture/confirmed', screenId: 'capture-confirmed' },
    ],
  },
  screens: {
    ...dashboard.screens,
    ...map.screens,
    ...events.screens,
    ...campaigns.screens,
    ...capture.screens,
    ...results.screens,
    ...profile.screens,
    ...monitoringContext.screens,
    ...auth.screens,
    ...siteDetails.screens,
    ...dataExchange.screens,
    ...eventMonitoring.screens,
    ...radar.screens,
    ...catchmentInfrastructure.screens,
    ...scientificSampling.screens,
    ...laboratory.screens,
    ...officialSources.screens,
  },
  dataBindings: bindings,
} satisfies AppManifest;
