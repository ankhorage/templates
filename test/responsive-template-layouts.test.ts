import { expect, test } from 'bun:test';

import type {
  NavigatorResponsiveSize,
  NavigatorRuntimePlatform,
} from '@ankhorage/contracts/navigator';
import { createNavigatorPlan, getNavigatorCatalog } from '@ankhorage/navigator';

import { listTemplates } from '../src/index';

const expoRouterRange = getNavigatorCatalog()
  .capabilities.flatMap((capability) => capability.dependencies)
  .find((dependency) => dependency.packageName === 'expo-router')?.versionRange;
const expoRouterVersion = expoRouterRange?.match(/\d+\.\d+\.\d+/u)?.[0];
if (!expoRouterVersion)
  throw new Error('Navigator must declare an Expo Router version requirement.');

const platforms: readonly NavigatorRuntimePlatform[] = ['android', 'ios', 'web'];
const responsiveSizes: readonly NavigatorResponsiveSize[] = ['compact', 'medium', 'expanded'];

test('every published template plans navigation at every supported responsive size', () => {
  for (const template of listTemplates()) {
    const manifest = template.createAppManifest();
    for (const platform of platforms) {
      for (const responsiveSize of responsiveSizes) {
        const plan = createNavigatorPlan(manifest.navigator, {
          expoRouterVersion,
          platform,
          responsiveSize,
        });
        expect(plan.diagnostics.filter(({ severity }) => severity === 'error')).toEqual([]);
      }
    }
  }
});

const expectedWidths = {
  'business_productivity/acquisition': {
    acquisition: 'wide',
    'acquisition-company': 'wide',
    'acquisition-list-company': 'wide',
    'acquisition-list': 'wide',
    'sign-in': 'default',
  },
  'business_productivity/urban-water-monitor': {
    'official-bafu-hydrology-data_10min_mean': 'default',
    'official-bafu-hydrology-live': 'default',
    'official-bafu-hydrology-stations': 'default',
    'official-bafu-nawa-trend-measurements-list': 'default',
    'official-bafu-nawa-trend-parameters-list': 'default',
    'official-bafu-nawa-trend-stations-list': 'default',
    'official-datalakes-dataset-get': 'default',
    'official-datalakes-file-get-recent-json': 'default',
    'official-datalakes-value-get-latest': 'default',
    'official-eawag-eric-package-search': 'default',
    'official-eawag-eric-package-show': 'default',
    'official-geo-admin-rest-feature-get': 'default',
    'official-meteoswiss-stac-smn-collection-get': 'default',
    'official-meteoswiss-stac-smn-readings': 'default',
    'official-meteoswiss-stac-smn-station-get': 'default',
    'official-meteoswiss-stac-smn-station-list': 'default',
    'official-opendata-swiss-package-search': 'default',
    'official-opendata-swiss-package-show': 'default',
    'official-sources': 'default',
    'official-zurich-hydrometric-stations-station-list': 'default',
    dashboard: 'default',
    map: 'wide',
    radar: 'default',
    events: 'default',
    'event-detail': 'default',
    'event-workshop': 'default',
    'event-stormwater': 'default',
    'event-walk': 'default',
    'event-autumn-clean-up': 'default',
    'event-induction': 'default',
    campaigns: 'default',
    'campaign-detail': 'default',
    'campaign-storm-drain': 'default',
    'campaign-plastic-free': 'default',
    'campaign-shoreline-survey': 'default',
    'field-capture': 'default',
    'capture-review': 'default',
    'capture-confirmed': 'default',
    results: 'default',
    profile: 'default',
    'monitoring-context': 'default',
    'project-access': 'default',
    'sign-in': 'default',
    'profile-reports-page': 'default',
    'profile-locations': 'default',
    'profile-notifications': 'default',
    'profile-preferences-page': 'default',
    'profile-help': 'default',
    'profile-about': 'default',
    activity: 'default',
    'site-detail-canal-lock': 'default',
    'site-detail-central-district': 'default',
    'site-detail-maplewood-creek': 'default',
    'site-detail-north-weir': 'default',
    'site-detail-harbour-basin': 'default',
    'site-detail-meadow-brook': 'default',
    'site-detail-linden-spring': 'default',
    'site-detail-east-footbridge': 'default',
    'site-detail-foundry-ditch': 'default',
    'site-detail-old-mill-pond': 'default',
    'site-detail-south-reservoir': 'default',
    'site-detail-stormwater-outfall': 'default',
    'site-detail-litter-hotspot': 'default',
    'site-detail-wetland-restoration': 'default',
    'site-detail': 'default',
    'data-sources': 'wide',
    'data-values': 'wide',
    'data-export': 'wide',
    'data-sharing': 'wide',
    'data-metadata': 'wide',
    'monitoring-events': 'default',
    'monitoring-event-detail': 'default',
    'monitoring-event-risk': 'default',
    'monitoring-event-results': 'default',
    'catchment-infrastructure': 'default',
    'catchment-infrastructure-detail': 'default',
    'uwm-science-planner': 'default',
    'uwm-science-samples': 'default',
    'uwm-science-passive': 'default',
    'uwm-science-sensors': 'default',
    'uwm-science-field-notes': 'default',
    'uwm-science-custody': 'default',
    'lab-pollutants': 'wide',
    'lab-results': 'wide',
    'lab-bioassays': 'wide',
    'lab-quality': 'wide',
  },
  'education_learning/sharkprey': {
    onboarding: 'narrow',
    'training-setup': 'narrow',
    'training-table-size': 'narrow',
    'training-street': 'narrow',
    'training-difficulty': 'narrow',
    'decision-table': 'wide',
    'answer-explanation': 'wide',
    'hand-history': 'default',
    stats: 'default',
    learn: 'default',
    settings: 'narrow',
  },
  'food_drink/nutriflow': {
    home: 'default',
    'log-meal': 'default',
    'log-results': 'default',
    'log-berry-oats': 'default',
    'log-green-bowl': 'default',
    'log-lemon-salmon': 'default',
    'log-added-berry-oats': 'narrow',
    'log-added-green-bowl': 'narrow',
    'log-added-lemon-salmon': 'narrow',
    recipes: 'default',
    plan: 'default',
    progress: 'default',
    community: 'default',
    profile: 'default',
    'recipe-details-green-bowl': 'default',
    'recipe-details-lemon-salmon': 'default',
    'recipe-details-berry-oats': 'default',
    settings: 'narrow',
  },
  'games/grossmeister': {
    play: 'default',
    lobby: 'default',
    waiting: 'default',
    coin: 'default',
    match: 'default',
    result: 'default',
    'sign-in': 'default',
    'sign-up': 'default',
  },
  'lifestyle/stillpath': {
    'stillpath-home': 'default',
    'stillpath-journal': 'default',
    'stillpath-rituals': 'default',
    'stillpath-profile': 'default',
  },
  'social_community/chat': {
    friends: 'default',
    chats: 'default',
    direct: 'default',
  },
  'social_community/social-media-manager': {
    'sign-in': 'narrow',
    'sign-up': 'narrow',
    channels: 'wide',
    onboarding: 'narrow',
    calendar: 'wide',
    content: 'wide',
    library: 'wide',
    more: 'wide',
    approvals: 'wide',
    analytics: 'wide',
    audit: 'default',
    automation: 'default',
  },
  'books_reading/reader': {
    home: 'default',
    library: 'default',
    discover: 'default',
    profile: 'default',
    'book-details': 'default',
    reader: 'wide',
    settings: 'narrow',
  },
  'utilities_tools/minimal-application': {
    home: 'default',
  },
};

test('every published screen declares its deliberate content width', () => {
  const widths = Object.fromEntries(
    listTemplates().map((template) => [
      template.selector,
      Object.fromEntries(
        Object.entries(template.createAppManifest().screens).map(([screenId, screen]) => [
          screenId,
          // A root View only frames an edge-to-edge header around the Screen that owns the width.
          (screen.root.children?.find(({ type }) => type === 'Screen') ?? screen.root).props?.width,
        ]),
      ),
    ]),
  );

  expect(widths).toEqual(expectedWidths);
});
