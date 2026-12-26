import type {
  AppManifest,
  BindingExpression,
  ComponentDataBindingRegistry,
  SerializableValue,
  UiNode,
} from '@ankhorage/contracts';

import { BASE_INFRA } from '../../../../internal/defaults.js';
import { createHeadingNode } from '../../../../internal/createHeadingNode.js';
import { createTextNode } from '../../../../internal/createTextNode.js';
import { createPrimaryActionNode } from '../../../../internal/createPrimaryActionNode.js';
import { createNavigateBinding } from '../../../../internal/createNavigateBinding.js';
import { createValidatedManifest } from '../../../../internal/createValidatedManifest.js';
import { createCampaignsFeature } from './features/createCampaignsFeature.js';
import { createCaptureFeature } from './features/createCaptureFeature.js';
import { createEventsFeature } from './features/createEventsFeature.js';
import { createProfileFeature } from './features/createProfileFeature.js';
import { createResultsFeature } from './features/createResultsFeature.js';
import { literal } from './utils/literal.js';

/*** Return the complete portable Urban Water Monitor demonstration manifest. */
export default function createAppManifest(): AppManifest {
  return createValidatedManifest(manifest);
}

/*** Render the static map asset through the portable runtime media contract. */
function mapImage(id: string): UiNode {
  return {
    id,
    type: 'Image',
    props: {
      source: { mediaId: 'urban-water-map' },
      alt: 'Static illustration of monitoring sites, watercourses, streets, and green spaces.',
      fit: 'cover',
      aspectRatio: 1.5,
      radius: 'm',
    },
  };
}

type MapSiteKind = 'issues' | 'monitoring' | 'projects';

interface MapSite {
  readonly id: string;
  readonly kind: MapSiteKind;
  readonly latitude: number;
  readonly longitude: number;
  readonly title: string;
  readonly eyebrow: string;
  readonly description: string;
  readonly ph?: string;
  readonly turbidity?: string;
  readonly nitrate?: string;
}

const MAP_STATE_NAMESPACE = 'urbanWater';
const DEFAULT_MAP_SITE_ID = 'riverside-park';
const MAP_FILTER_KINDS: readonly MapSiteKind[] = ['monitoring', 'issues', 'projects'];

/** Deterministic demonstration sites. Context and modelled risk are decision support, not verified measurements. */
const MAP_SITES: readonly MapSite[] = [
  {
    id: 'riverside-park',
    kind: 'monitoring',
    latitude: 47.3769,
    longitude: 8.5417,
    title: 'Riverside Park',
    eyebrow: 'Monitoring site',
    description: 'Field observation · updated 2 hours ago · demo data, not a live feed.',
    ph: '7.1',
    turbidity: '2.4 NTU',
    nitrate: '1.2 mg/L',
  },
  {
    id: 'canal-lock',
    kind: 'monitoring',
    latitude: 47.3801,
    longitude: 8.5352,
    title: 'Canal lock',
    eyebrow: 'Monitoring site',
    description: 'Sensor measurement · updated yesterday · demo data, not a live feed.',
    ph: '7.4',
    turbidity: '3.1 NTU',
  },
  {
    id: 'stormwater-outfall',
    kind: 'issues',
    latitude: 47.3722,
    longitude: 8.5489,
    title: 'Stormwater outfall',
    eyebrow: 'Reported issue',
    description:
      'Community field observation of discoloured discharge. Unverified: not a laboratory result.',
  },
  {
    id: 'litter-hotspot',
    kind: 'issues',
    latitude: 47.3743,
    longitude: 8.5301,
    title: 'Litter hotspot',
    eyebrow: 'Reported issue',
    description: 'Modelled risk from public context. Decision support, not a verified measurement.',
  },
  {
    id: 'wetland-restoration',
    kind: 'projects',
    latitude: 47.3835,
    longitude: 8.5462,
    title: 'Wetland restoration',
    eyebrow: 'Community project',
    description: 'Planned project area from public context. No water-quality measurement attached.',
  },
];

/** Authored camera for the Map node; the released Map is uncontrolled after mount. */
const MAP_CAMERA = {
  center: { latitude: 47.3772, longitude: 8.5405 },
  zoom: 13,
  bearing: 0,
  pitch: 0,
};

/*** Read one Urban Water Monitor map state entry with a deterministic fallback. */
function mapState(path: string, fallback: string): BindingExpression {
  return {
    kind: 'fallback',
    value: { capability: `state.${MAP_STATE_NAMESPACE}`, path },
    fallback: literal(fallback),
  };
}

/*** Convert a demonstration site to the released serializable Map marker contract. */
function toMarker(site: MapSite): SerializableValue {
  return {
    id: site.id,
    latitude: site.latitude,
    longitude: site.longitude,
    title: site.title,
    description: `${site.eyebrow} · ${site.description}`,
  };
}

/*** Select the markers shown for one filter value. */
function markersFor(filter: 'all' | MapSiteKind): SerializableValue {
  return MAP_SITES.filter((site) => filter === 'all' || site.kind === filter).map(toMarker);
}

/*** Resolve a per-site field from the selected site id; absent fields use the given fallback. */
function selectedSiteField(
  read: (site: MapSite) => string | undefined,
  fallback: string,
): BindingExpression {
  return {
    kind: 'lookup',
    source: mapState('selectedSiteId', DEFAULT_MAP_SITE_ID),
    cases: MAP_SITES.map((site) => ({ key: site.id, value: literal(read(site) ?? fallback) })),
    fallback: literal(fallback),
  };
}

/*** Bind one selected-site card or metric prop to the selected site. */
function selectedSiteBinding(
  componentId: string,
  componentType: string,
  props: Readonly<Record<string, BindingExpression>>,
): ComponentDataBindingRegistry[string] {
  return {
    componentId,
    componentType,
    props: Object.fromEntries(Object.entries(props).map(([name, value]) => [name, { value }])),
  };
}

/*** Create the Map, filter and selected-site bindings that use only released owner events and props. */
function createMapBindings(): ComponentDataBindingRegistry {
  const noMeasurement = 'No measurement';
  return {
    'map-view': {
      componentId: 'map-view',
      componentType: 'Map',
      props: {
        markers: {
          value: {
            kind: 'lookup',
            source: mapState('filter', 'all'),
            cases: MAP_FILTER_KINDS.map((kind) => ({
              key: kind,
              value: literal(markersFor(kind)),
            })),
            fallback: literal(markersFor('all')),
          },
        },
        selectedMarkerId: { value: mapState('selectedSiteId', DEFAULT_MAP_SITE_ID) },
      },
      events: {
        markerPress: [
          {
            target: {
              capability: 'state.set',
              input: {
                path: literal(`${MAP_STATE_NAMESPACE}.selectedSiteId`),
                value: { capability: 'map.markerPress', path: 'payload.id' },
              },
            },
          },
        ],
      },
    },
    'map-filters': {
      componentId: 'map-filters',
      componentType: 'ChipGroup',
      props: { value: { value: mapState('filter', 'all') } },
      events: {
        valueChange: [
          {
            target: {
              capability: 'state.set',
              input: {
                path: literal(`${MAP_STATE_NAMESPACE}.filter`),
                value: { capability: 'chipGroup.valueChange', path: 'payload.value' },
              },
            },
          },
        ],
      },
    },
    'map-site-summary': selectedSiteBinding('map-site-summary', 'Card', {
      title: selectedSiteField((site) => site.title, 'Select a site'),
      eyebrow: selectedSiteField((site) => site.eyebrow, 'Demo site'),
      description: selectedSiteField((site) => site.description, 'Select a marker on the map.'),
    }),
    'map-ph': selectedSiteBinding('map-ph', 'MetricCard', {
      value: selectedSiteField((site) => site.ph, '–'),
      description: selectedSiteField(
        (site) => (site.ph ? 'field observation' : undefined),
        noMeasurement,
      ),
    }),
    'map-turbidity': selectedSiteBinding('map-turbidity', 'MetricCard', {
      value: selectedSiteField((site) => site.turbidity, '–'),
      description: selectedSiteField(
        (site) => (site.turbidity ? 'sensor measurement' : undefined),
        noMeasurement,
      ),
    }),
    'map-nitrate': selectedSiteBinding('map-nitrate', 'MetricCard', {
      value: selectedSiteField((site) => site.nitrate, '–'),
      description: selectedSiteField(
        (site) => (site.nitrate ? 'laboratory result' : undefined),
        noMeasurement,
      ),
    }),
  };
}

const events = createEventsFeature();
const campaigns = createCampaignsFeature();
const capture = createCaptureFeature();
const results = createResultsFeature();
const profile = createProfileFeature();

const bindings: ComponentDataBindingRegistry = {
  ...createMapBindings(),
  'dashboard-map': createNavigateBinding('dashboard-map', 'Button', '/map'),
  'dashboard-capture': createNavigateBinding('dashboard-capture', 'Button', '/capture'),
  'dashboard-campaigns': createNavigateBinding('dashboard-campaigns', 'Button', '/campaigns'),
  'dashboard-results': createNavigateBinding('dashboard-results', 'Button', '/results'),
  'map-site-details': createNavigateBinding('map-site-details', 'Button', '/map/riverside-park'),
  'map-events': createNavigateBinding('map-events', 'Button', '/events'),
  'site-capture': createNavigateBinding('site-capture', 'Button', '/capture'),
  ...events.bindings,
  ...campaigns.bindings,
  ...capture.bindings,
  ...results.bindings,
  ...profile.bindings,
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
] as const;

const media = Object.fromEntries(
  [
    ...PHOTOS.map((name) => bundledAsset(`uwm-${name}`, name, `assets/images/${name}.jpg`)),
    bundledAsset('uwm-profile-taylor', 'Profile avatar', 'assets/images/profile-taylor.png'),
    ...ICONS.map((name) =>
      bundledAsset(`uwm-icon-${name}`, `${name} icon`, `assets/images/svg/${name}.svg`),
    ),
    ...['home', 'map', 'report', 'profile'].map((name) =>
      bundledAsset(`uwm-nav-${name}`, `${name} navigation icon`, `assets/images/svg/${name}.svg`),
    ),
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
      light: { primaryColor: '#0A72E8', harmony: 'analogous' },
      dark: { primaryColor: '#52A7FF', harmony: 'analogous' },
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
  infra: structuredClone(BASE_INFRA),
  media: {
    assets: {
      'urban-water-map': {
        id: 'urban-water-map',
        name: 'Urban water monitoring map',
        kind: 'image',
        source: { kind: 'bundled', path: 'assets/images/urban-water-map.png' },
        contentType: 'image/png',
        metadata: { width: 1536, height: 1024 },
      },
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
          presentation: 'bottom',
          initialRouteName: 'dashboard',
          routes: [
            {
              name: 'dashboard',
              path: '/',
              label: 'Dashboard',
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
              label: 'Report',
              screenId: 'field-capture',
              icon: { source: { mediaId: 'uwm-nav-report' } },
            },
            {
              name: 'campaigns',
              path: '/campaigns',
              label: 'Campaigns',
              screenId: 'campaigns',
              icon: { source: { mediaId: 'uwm-icon-campaigns' } },
            },
            {
              name: 'profile',
              path: '/profile',
              label: 'Profile',
              screenId: 'profile',
              icon: { source: { mediaId: 'uwm-nav-profile' } },
            },
            // Reachable first-class routes that keep the bottom navigation visible.
            {
              name: 'events',
              path: '/events',
              label: 'Events',
              screenId: 'events',
              showInPrimaryNavigation: false,
              primaryNavigation: { activeRouteName: 'campaigns' },
            },
            {
              name: 'results',
              path: '/results',
              label: 'Results',
              screenId: 'results',
              showInPrimaryNavigation: false,
              primaryNavigation: { activeRouteName: 'dashboard' },
            },
          ],
        },
      },
      { name: 'site-riverside', path: '/map/riverside-park', screenId: 'site-detail' },
      ...events.routes,
      ...campaigns.routes,
      ...profile.routes,
      { name: 'capture-review', path: '/capture/review', screenId: 'capture-review' },
      { name: 'capture-confirmed', path: '/capture/confirmed', screenId: 'capture-confirmed' },
    ],
  },
  screens: {
    dashboard: {
      id: 'dashboard',
      name: 'Dashboard',
      title: 'Good morning, Taylor',
      description: 'A truthful operational summary for the local demo dataset.',
      root: {
        id: 'dashboard-root',
        type: 'Screen',
        props: { width: 'default', scroll: true },
        children: [
          createHeadingNode('dashboard-title', 'Good morning, Taylor', 1),
          createTextNode('dashboard-lead', 'Clean water starts with documented evidence.', 'lead'),
          {
            id: 'dashboard-health',
            type: 'Card',
            props: {
              title: 'City water health · demo overview',
              eyebrow: 'Demo summary',
              description:
                'Illustrative summary only. No live water-quality assessment is calculated in this starter.',
              tone: 'subtle',
            },
            children: [
              {
                id: 'dashboard-sites',
                type: 'MetricCard',
                props: {
                  label: 'Sites monitored',
                  value: '12',
                  description: 'demo locations',
                  compact: true,
                },
              },
              {
                id: 'dashboard-issues',
                type: 'MetricCard',
                props: {
                  label: 'Open issues',
                  value: '2',
                  description: 'field observations',
                  compact: true,
                },
              },
              {
                id: 'dashboard-standard',
                type: 'MetricCard',
                props: {
                  label: 'Reference-range rate',
                  value: 'N/A',
                  description: 'Not calculated from demo records',
                  compact: true,
                },
              },
            ],
          },
          createHeadingNode('dashboard-activity', 'Recent activity'),
          {
            id: 'dashboard-activity-sample',
            type: 'Card',
            props: {
              title: 'Water sample received',
              description: 'Riverside Park · laboratory result · 2 hours ago',
              compact: true,
            },
          },
          {
            id: 'dashboard-activity-issue',
            type: 'Card',
            props: {
              title: 'Issue documented',
              description: 'Storm-drain overflow observation · 5 hours ago',
              compact: true,
            },
          },
          createPrimaryActionNode('dashboard-map', 'Explore monitoring map'),
          createPrimaryActionNode('dashboard-capture', 'Create field report'),
          createPrimaryActionNode('dashboard-campaigns', 'View campaigns'),
          createPrimaryActionNode('dashboard-results', 'Review verified results'),
        ],
      },
    },
    map: {
      id: 'map',
      name: 'Map',
      title: 'Water map',
      description: 'Interactive map of monitoring sites, reported issues, and projects.',
      root: {
        id: 'map-root',
        type: 'Screen',
        props: { width: 'wide', scroll: true },
        children: [
          createHeadingNode('map-title', 'Water map', 1),
          createTextNode(
            'map-demo-note',
            'Demo data, not a live feed. Public context and modelled risk are decision support, not verified measurements. Search is visual only.',
            'bodySmall',
          ),
          {
            id: 'map-search',
            type: 'SearchInput',
            props: {
              value: '',
              placeholder: 'Search locations, sites, or areas',
              readOnly: true,
              disabled: true,
            },
          },
          {
            id: 'map-filters',
            type: 'ChipGroup',
            props: {
              items: [
                { value: 'all', label: 'All' },
                { value: 'monitoring', label: 'Monitoring' },
                { value: 'issues', label: 'Issues' },
                { value: 'projects', label: 'Projects' },
              ],
              size: 's',
              wrap: true,
            },
          },
          {
            id: 'map-view',
            type: 'Map',
            props: {
              camera: MAP_CAMERA,
              markers: markersFor('all'),
              selectedMarkerId: DEFAULT_MAP_SITE_ID,
              height: 360,
              accessibilityLabel:
                'Map of demonstration monitoring sites, reported issues, and projects.',
            },
          },
          {
            id: 'map-site-summary',
            type: 'Card',
            props: {
              title: 'Riverside Park',
              eyebrow: 'Monitoring site',
              description: 'Field observation · updated 2 hours ago · demo data, not a live feed.',
            },
            children: [
              {
                id: 'map-ph',
                type: 'MetricCard',
                props: {
                  label: 'pH',
                  value: '7.1',
                  description: 'field observation',
                  compact: true,
                },
              },
              {
                id: 'map-turbidity',
                type: 'MetricCard',
                props: {
                  label: 'Turbidity',
                  value: '2.4 NTU',
                  description: 'sensor measurement',
                  compact: true,
                },
              },
              {
                id: 'map-nitrate',
                type: 'MetricCard',
                props: {
                  label: 'Nitrate',
                  value: '1.2 mg/L',
                  description: 'laboratory result',
                  compact: true,
                },
              },
            ],
          },
          createPrimaryActionNode('map-site-details', 'View Riverside Park evidence'),
          createPrimaryActionNode('map-events', 'View community events'),
        ],
      },
    },
    ...events.screens,
    ...campaigns.screens,
    ...capture.screens,
    ...results.screens,
    ...profile.screens,
    'site-detail': {
      id: 'site-detail',
      name: 'Riverside Park',
      title: 'Riverside Park evidence',
      description: 'Provenance-aware detail for one deterministic site.',
      root: {
        id: 'site-detail-root',
        type: 'Screen',
        props: { width: 'default', scroll: true },
        children: [
          createHeadingNode('site-detail-title', 'Riverside Park', 1),
          mapImage('site-detail-map'),
          createTextNode(
            'site-detail-provenance',
            'Location context is a static visual. pH is a field observation; turbidity is a sensor measurement; nitrate is a laboratory result.',
          ),
          createPrimaryActionNode('site-capture', 'Create field report'),
        ],
      },
    },
  },
  dataBindings: bindings,
} satisfies AppManifest;
