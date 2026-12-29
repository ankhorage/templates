import type {
  BindingExpression,
  ComponentDataBindingRegistry,
  EventBinding,
  ScreenRegistry,
  ScreenSpec,
  UiNode,
} from '@ankhorage/contracts';

import { DEFAULT_SITE_ID, DEMO_SITES } from '../constants/demoSites.js';
import { SITE_SUMMARY_MEASUREMENTS } from '../constants/measurements.js';
import type { DemoSite } from '../types/demoSite.js';
import { createBinding } from '../utils/createBinding.js';
import { createHeader } from '../utils/createHeader.js';
import { createLookup } from '../utils/createLookup.js';
import { createNavigateAction } from '../utils/createNavigateAction.js';
import { createNode } from '../utils/createNode.js';
import { createPage } from '../utils/createPage.js';
import { createPressAction } from '../utils/createPressAction.js';
import { createSearchTerms } from '../utils/createSearchTerms.js';
import { createSetStateAction } from '../utils/createSetStateAction.js';
import { createSiteMarker } from '../utils/createSiteMarker.js';
import { createSiteRouteAction } from '../utils/createSiteRouteAction.js';
import { formatReading } from '../utils/formatReading.js';
import { literal } from '../utils/literal.js';
import { readState } from '../utils/readState.js';

const KIND_LABELS = {
  monitoring: 'Monitoring Site',
  issues: 'Reported Issue',
  projects: 'Community Project',
} as const;

const PROVENANCE = { ph: 'Field observation', turbidity: 'Sensor', nitrate: 'Laboratory' } as const;

const UNIT_LABELS = { ph: 'pH', turbidity: 'Turbidity\nNTU', nitrate: 'Nitrate\nmg/L' } as const;

/*** Read configured location rows while keeping the explicit map demonstration separate. */
function loadedLocations(): BindingExpression {
  return {
    kind: 'fallback',
    value: {
      capability: 'api.urban-water-monitor.location.list',
      result: 'uwmMap.locations',
      path: 'data',
    },
    fallback: literal([]),
  };
}

/*** Build the searchable, filterable monitoring map with its selected-site card. */
export function createMapFeature(): {
  readonly screens: ScreenRegistry;
  readonly bindings: ComponentDataBindingRegistry;
} {
  const list = createSiteList();
  const card = createSiteCard();
  const recenter = createPressAction({
    type: 'IconButton',
    id: 'map-recenter',
    props: {
      iconName: 'navigate-outline',
      label: 'Recenter on the selected demo site',
      variant: 'soft',
    },
    actions: [createRecenterAction()],
  });
  const listToggle = createPressAction({
    type: 'IconButton',
    id: 'map-list-toggle',
    props: { iconName: 'search-circle-outline', label: 'Show matching sites', variant: 'ghost' },
    actions: [
      createSetStateAction(
        'map.showList',
        createLookup(readState('map.showList', false), [[true, literal(false)]], true),
      ),
    ],
  });
  return {
    screens: {
      map: withWideLayout({
        ...createPage(
          {
            id: 'map',
            title: 'Water Map',
            description: 'Demo monitoring sites, reported issues and projects.',
          },
          [
            createHeader('map', 'Water Map', listToggle.node),
            createNode('SearchInput', 'map-search', {
              value: '',
              placeholder: 'Search locations, sites, or areas',
              clearable: true,
            }),
            createNode('ChipGroup', 'map-filters', {
              items: [
                { value: 'all', label: 'All' },
                { value: 'monitoring', label: 'Monitoring' },
                { value: 'issues', label: 'Issues' },
                { value: 'projects', label: 'Projects' },
              ],
              value: 'all',
              size: 's',
              wrap: true,
            }),
            createNode('Heading', 'map-live-locations-heading', {
              text: 'Configured locations',
              level: 2,
              size: 'h6',
            }),
            createNode('Text', 'map-live-locations-status', {
              text: 'Loading configured locations…',
              variant: 'caption',
              emphasis: 'muted',
            }),
            {
              ...createNode('View', 'map-live-location-row', { py: 'xs' }, [
                createNode(
                  'Pressable',
                  'map-live-location-select',
                  {
                    accessibilityLabel: 'Select configured location',
                  },
                  [createNode('Text', 'map-live-location-name', { text: '' })],
                ),
                createNode('Button', 'map-live-location-radar', {
                  children: 'Radar precipitation',
                  variant: 'soft',
                  size: 's',
                }),
              ]),
              repeat: { source: loadedLocations(), itemAlias: 'location', keyPath: 'id' },
            },
            createNode('Text', 'map-demo-locations-heading', {
              text: 'Demonstration map',
              variant: 'caption',
              emphasis: 'muted',
            }),
            list.node,
            createNode('View', 'map-empty', { when: false }, [
              createNode('Text', 'map-empty-text', {
                text: 'No demo sites match this search and filter.',
                variant: 'bodySmall',
              }),
            ]),
            createNode('View', 'map-stage', {}, [
              createNode('Map', 'map-view', {
                camera: {
                  center: { latitude: 47.3755, longitude: 8.5417 },
                  zoom: 13,
                  bearing: 0,
                  pitch: 0,
                },
                // Every marker is authored here so hosts can preload all registered artwork.
                markers: DEMO_SITES.map(createSiteMarker),
                selectedMarkerId: DEFAULT_SITE_ID,
                showSelectedSummary: false,
                height: 520,
                accessibilityLabel:
                  'Map of demonstration monitoring sites, reported issues and projects.',
              }),
              createNode(
                'AbsoluteView',
                'map-recenter-layer',
                { placement: 'top-right', padding: 12, blocking: false },
                [createNode('View', 'map-recenter-box', {}, [recenter.node])],
              ),
              createNode(
                'AbsoluteView',
                'map-card-layer',
                { placement: 'bottom', padding: 8, blocking: false },
                // The bottom inset keeps the map provider attribution visible below the card.
                [createNode('View', 'map-card-box', { width: '100%', pb: 'l' }, [card.node])],
              ),
            ]),
          ],
        ),
        dataLoaders: [
          {
            capability: 'api.urban-water-monitor.location.list',
            result: 'uwmMap.locations',
            input: { query: { kind: 'object', fields: { sort: literal('name') } } },
          },
        ],
      }),
    },
    bindings: {
      ...list.bindings,
      ...card.bindings,
      ...recenter.bindings,
      ...listToggle.bindings,
      ...createControlBindings(),
      ...createMapViewBindings(),
      'map-live-locations-status': {
        componentId: 'map-live-locations-status',
        componentType: 'Text',
        props: {
          text: {
            value: {
              kind: 'string',
              parts: [
                { kind: 'transform', value: loadedLocations(), transforms: ['length'] },
                literal(' configured locations'),
              ],
            },
            loading: { state: 'loading', value: literal('Loading configured locations…') },
            empty: { state: 'empty', value: literal('No configured locations are available.') },
            error: { state: 'error', value: literal('Configured locations could not be loaded.') },
          },
        },
      },
      ...createBinding('map-live-location-name', 'Text', {
        props: { text: { capability: 'context.location', path: 'name' } },
      }),
      ...createBinding('map-live-location-select', 'Pressable', {
        events: {
          press: [
            createSetStateAction('map.selectedSiteId', {
              capability: 'context.location',
              path: 'id',
            }),
            createSetStateAction('uwmContext.locationId', {
              capability: 'context.location',
              path: 'id',
            }),
          ],
        },
      }),
      ...createBinding('map-live-location-radar', 'Button', {
        events: {
          press: [
            createSetStateAction('radar.locationId', {
              capability: 'context.location',
              path: 'id',
            }),
            createNavigateAction('/map/radar'),
          ],
        },
      }),
    },
  };
}

/*** Let the map screen use the wide content width on large viewports. */
function withWideLayout(screen: ScreenSpec): ScreenSpec {
  return { ...screen, root: { ...screen.root, props: { ...screen.root.props, width: 'wide' } } };
}

/*** Read the selected site id. */
function selectedSite(): BindingExpression {
  return readState('map.selectedSiteId', DEFAULT_SITE_ID);
}

/*** Ask the mounted map to recenter; each press adds one request. */
function createRecenterAction(): EventBinding {
  return {
    target: {
      capability: 'state.update',
      input: {
        path: literal('urbanWater.map.recenters'),
        update: { kind: 'object', fields: { kind: literal('append'), value: literal(true) } },
      },
    },
  };
}

/*** Match one site against the local query. */
function matchesQuery(site: DemoSite): BindingExpression {
  return createLookup(
    { kind: 'transform', value: readState('map.query', ''), transforms: ['trim', 'lowercase'] },
    [
      ['', literal(true)],
      ...createSearchTerms([site.name, site.area]).map((term) => [term, literal(true)] as const),
    ],
    false,
  );
}

/*** Keep only the markers matching both the query and the selected filter. */
function visibleMarkers(): BindingExpression {
  const filter = readState('map.filter', 'all');
  return {
    kind: 'filter',
    source: {
      kind: 'array',
      items: DEMO_SITES.map((site) => ({
        kind: 'object',
        fields: {
          ...Object.fromEntries(
            Object.entries(createSiteMarker(site)).map(([name, value]) => [name, literal(value)]),
          ),
          kind: literal(site.kind),
          match: matchesQuery(site),
        },
      })),
    },
    rules: [
      { path: 'match', value: literal(true) },
      {
        path: 'kind',
        value: filter,
        when: { source: filter, operator: 'neq', value: literal('all') },
      },
    ],
  };
}

/*** Bind markers, selection and the recenter camera target of the map. */
function createMapViewBindings(): ComponentDataBindingRegistry {
  const requests: BindingExpression = {
    kind: 'transform',
    value: readState('map.recenters', []),
    transforms: ['length'],
  };
  return createBinding('map-view', 'Map', {
    props: {
      markers: visibleMarkers(),
      selectedMarkerId: selectedSite(),
      cameraTarget: {
        kind: 'lookup',
        source: requests,
        // Before the first request there is no target, so the authored camera stays.
        cases: [{ key: 0, value: { capability: 'state.urbanWater', path: 'map.noTarget' } }],
        fallback: {
          kind: 'object',
          fields: {
            requestId: { kind: 'transform', value: requests, transforms: ['string'] },
            center: createLookup(
              selectedSite(),
              DEMO_SITES.map(
                ({ id, latitude, longitude }) => [id, literal({ latitude, longitude })] as const,
              ),
              { latitude: 47.3769, longitude: 8.5417 },
            ),
            zoom: literal(14),
          },
        },
      },
    },
    events: {
      markerPress: [
        createSetStateAction('map.selectedSiteId', {
          capability: 'map.markerPress',
          path: 'payload.id',
        }),
        createSetStateAction('uwmContext.locationId', {
          capability: 'map.markerPress',
          path: 'payload.id',
        }),
      ],
    },
  });
}

/*** Bind the search field, the filter chips and the empty-result notice. */
function createControlBindings(): ComponentDataBindingRegistry {
  return {
    ...createBinding('map-search', 'SearchInput', {
      props: { value: readState('map.query', '') },
      events: {
        valueChange: [
          createSetStateAction('map.query', {
            capability: 'searchInput.valueChange',
            path: 'payload.value',
          }),
        ],
        clear: [createSetStateAction('map.query', literal(''))],
      },
    }),
    ...createBinding('map-filters', 'ChipGroup', {
      props: { value: readState('map.filter', 'all') },
      events: {
        valueChange: [
          createSetStateAction('map.filter', {
            capability: 'chipGroup.valueChange',
            path: 'payload.value',
          }),
        ],
      },
    }),
    ...createBinding('map-empty', 'View', {
      props: {
        when: createLookup(
          { kind: 'transform', value: visibleMarkers(), transforms: ['length'] },
          [[0, literal(true)]],
          false,
        ),
      },
    }),
  };
}

/*** List the matching sites as an alternative way to select a marker. */
function createSiteList(): {
  readonly node: UiNode;
  readonly bindings: ComponentDataBindingRegistry;
} {
  const rows = DEMO_SITES.map((site) => {
    const id = `map-result-${site.id}`;
    const press = createPressAction({
      type: 'Button',
      id,
      props: { children: `${site.name} · ${site.area}`, variant: 'ghost', size: 's' },
      actions: [
        createSetStateAction('map.selectedSiteId', literal(site.id)),
        createRecenterAction(),
        createSetStateAction('map.showList', literal(false)),
      ],
    });
    return {
      node: createNode('View', `${id}-row`, {}, [press.node]),
      bindings: {
        ...press.bindings,
        ...createBinding(`${id}-row`, 'View', {
          props: {
            when: createLookup(
              readState('map.filter', 'all'),
              [
                ['all', matchesQuery(site)],
                [site.kind, matchesQuery(site)],
              ],
              false,
            ),
          },
        }),
      },
    };
  });
  return {
    node: createNode(
      'View',
      'map-results',
      { when: false, gap: 'xs' },
      rows.map((row) => row.node),
    ),
    bindings: Object.assign(
      {},
      createBinding('map-results', 'View', { props: { when: readState('map.showList', false) } }),
      ...rows.map((row) => row.bindings),
    ),
  };
}

/*** Resolve one field of the selected site. */
function siteField(read: (site: DemoSite) => string | boolean): BindingExpression {
  return createLookup(
    selectedSite(),
    DEMO_SITES.map((site) => [site.id, literal(read(site))] as const),
    read(DEMO_SITES[0] as DemoSite),
  );
}

/*** Show one reading of the selected site without its unit, or a dash when none exists. */
function readingValue(key: (typeof SITE_SUMMARY_MEASUREMENTS)[number]['key']): BindingExpression {
  return siteField((site) => site[key]?.toFixed(1) ?? '–');
}

/*** Create the selected-site evidence card shown over the bottom of the map. */
function createSiteCard(): {
  readonly node: UiNode;
  readonly bindings: ComponentDataBindingRegistry;
} {
  const first = DEMO_SITES[0] as DemoSite;
  const metrics = SITE_SUMMARY_MEASUREMENTS.map(({ key }) => {
    const id = `map-${key}`;
    return {
      node: createNode('View', id, { flex: 1, align: 'center' }, [
        createNode('Heading', `${id}-value`, {
          text: first[key]?.toFixed(1) ?? '–',
          level: 3,
          size: 'h5',
        }),
        createNode('Text', `${id}-unit`, {
          text: UNIT_LABELS[key],
          variant: 'caption',
          align: 'center',
        }),
        createNode('Text', `${id}-provenance`, {
          text: PROVENANCE[key],
          variant: 'caption',
          emphasis: 'muted',
          align: 'center',
        }),
      ]),
      bindings: {
        ...createBinding(`${id}-value`, 'Heading', { props: { text: readingValue(key) } }),
        ...createBinding(`${id}-provenance`, 'Text', {
          props: {
            text: siteField((site) =>
              formatReading(site, key) === 'No measurement' ? 'No measurement' : PROVENANCE[key],
            ),
          },
        }),
      },
    };
  });
  return {
    node: createNode('Card', 'map-site-card', { compact: true }, [
      createNode('View', 'map-site-heading', { direction: 'row', align: 'center', gap: 's' }, [
        createNode('Icon', 'map-site-status', {
          source: { mediaId: 'uwm-icon-dot' },
          size: 18,
          color: 'success',
        }),
        createNode('View', 'map-site-copy', { flex: 1 }, [
          createNode('Heading', 'map-site-name', { text: first.name, level: 2, size: 'h6' }),
          createNode('Text', 'map-site-kind', {
            text: KIND_LABELS[first.kind],
            variant: 'caption',
          }),
        ]),
        createNode('Icon', 'map-site-chevron', {
          source: { mediaId: 'uwm-icon-chevron' },
          size: 18,
        }),
      ]),
      createNode('Divider', 'map-site-divider'),
      createNode(
        'View',
        'map-site-metrics',
        { direction: 'row', gap: 's' },
        metrics.map((metric) => metric.node),
      ),
      createNode('View', 'map-site-note', { when: false }, [
        createNode('Text', 'map-site-note-text', { text: '', variant: 'caption' }),
      ]),
      createNode('View', 'map-site-updated', { direction: 'row', align: 'center', gap: 'xs' }, [
        createNode('Icon', 'map-site-updated-icon', {
          source: { mediaId: 'uwm-icon-about' },
          size: 14,
        }),
        createNode('Text', 'map-site-updated-text', {
          text: `Last updated ${first.updated} · demo data`,
          variant: 'caption',
          emphasis: 'muted',
        }),
      ]),
    ]),
    bindings: Object.assign(
      {},
      createBinding('map-site-card', 'Card', {
        events: { press: [createSiteRouteAction(selectedSite())] },
      }),
      createBinding('map-site-status', 'Icon', {
        props: { color: siteField((site) => (site.marker === 'warning' ? 'warning' : 'success')) },
      }),
      createBinding('map-site-name', 'Heading', {
        props: { text: siteField((site) => site.name) },
      }),
      createBinding('map-site-kind', 'Text', {
        props: { text: siteField((site) => KIND_LABELS[site.kind]) },
      }),
      createBinding('map-site-note', 'View', {
        props: { when: siteField((site) => site.kind !== 'monitoring') },
      }),
      createBinding('map-site-note-text', 'Text', {
        props: { text: siteField((site) => site.description) },
      }),
      createBinding('map-site-updated-text', 'Text', {
        props: { text: siteField((site) => `Last updated ${site.updated} · demo data`) },
      }),
      ...metrics.map((metric) => metric.bindings),
    ),
  };
}
