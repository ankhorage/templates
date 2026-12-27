import type {
  BindingExpression,
  ComponentDataBindingRegistry,
  ScreenRegistry,
  UiNode,
} from '@ankhorage/contracts';

import { DEMO_SITES } from '../constants/demoSites.js';
import { MEASUREMENTS } from '../constants/measurements.js';
import type { DemoSite } from '../types/demoSite.js';
import { createBinding } from '../utils/createBinding.js';
import { createControl } from '../utils/createControl.js';
import { createHeader } from '../utils/createHeader.js';
import { createLookup } from '../utils/createLookup.js';
import { createNode } from '../utils/createNode.js';
import { createPage } from '../utils/createPage.js';
import { createPressAction } from '../utils/createPressAction.js';
import { createSetStateAction } from '../utils/createSetStateAction.js';
import { createSiteRouteAction } from '../utils/createSiteRouteAction.js';
import { formatReading } from '../utils/formatReading.js';
import { isWithinRange } from '../utils/isWithinRange.js';
import { literal } from '../utils/literal.js';
import { readState } from '../utils/readState.js';

const SITES = DEMO_SITES.filter((site) => site.kind === 'monitoring').map(toResultSite);

const PERIODS = [
  { value: '7d', label: '7 Days', points: ['Apr 18', 'Apr 20', 'Apr 22', 'Apr 24'] },
  { value: '30d', label: '30 Days', points: ['Mar 27', 'Apr 3', 'Apr 10', 'Apr 17', 'Apr 24'] },
  { value: '3m', label: '3 Months', points: ['Feb', 'Mar', 'Apr'] },
] as const;

type ResultSite = ReturnType<typeof toResultSite>;

const DEFAULT_SITE = { currentPh: 7.1 };

/** Offsets from the current pH, oldest first; the last value equals the current measurement. */
const PH_OFFSETS = {
  '7d': [-0.1, 0.1, -0.1, 0],
  '30d': [0.3, 0.2, -0.1, 0.1, 0],
  '3m': [-0.2, 0.2, 0],
} as const;

/*** Build mode, period, site and provenance controls over deterministic demo evidence. */
export function createResultsFeature(): {
  readonly screens: ScreenRegistry;
  readonly bindings: ComponentDataBindingRegistry;
} {
  const mode = createControl({
    type: 'SegmentedControl',
    id: 'results-modes',
    path: 'results.mode',
    initial: 'quality',
    props: {
      items: [
        { value: 'quality', label: 'Water Quality' },
        { value: 'trends', label: 'Trends' },
        { value: 'insights', label: 'Insights' },
      ],
    },
  });
  const period = createControl({
    type: 'SegmentedControl',
    id: 'results-period',
    path: 'results.period',
    initial: '30d',
    props: { items: PERIODS.map(({ value, label }) => ({ value, label })), size: 's' },
  });
  const site = createControl({
    type: 'Select',
    id: 'results-site-select',
    path: 'results.site',
    initial: 'riverside-park',
    props: {
      label: 'Monitoring site',
      leadingIcon: { mediaId: 'uwm-icon-drop' },
      options: SITES.map(({ value, label }) => ({ value, label })),
    },
  });
  const source = createControl({
    type: 'SegmentedControl',
    id: 'results-source',
    path: 'results.source',
    initial: 'all',
    props: {
      size: 's',
      items: [
        { value: 'all', label: 'All sources' },
        { value: 'field', label: 'Field' },
        { value: 'sensor', label: 'Sensor' },
        { value: 'laboratory', label: 'Lab' },
      ],
    },
  });
  const filterToggle = createPressAction({
    type: 'IconButton',
    id: 'results-filter-toggle',
    props: { iconName: 'filter-outline', label: 'Filter by measurement source', variant: 'ghost' },
    actions: [
      createSetStateAction(
        'results.showFilter',
        createLookup(readState('results.showFilter', false), [[true, literal(false)]], true),
      ),
    ],
  });
  const evidence = createPressAction({
    type: 'Button',
    id: 'results-site',
    props: { children: 'View site evidence', variant: 'ghost' },
    actions: [createSiteRouteAction(readState('results.site', 'riverside-park'))],
  });
  const rows = MEASUREMENTS.map(createMeasurementRow);
  return {
    screens: {
      results: {
        ...createPage(
          {
            id: 'results',
            title: 'Results',
            description: 'Measured evidence is kept distinct from modelled decision support.',
          },
          [
            createHeader('results', 'Results', filterToggle.node),
            mode.node,
            createNode('View', 'results-filter', { when: false }, [source.node]),
            createNode('View', 'results-layout', { direction: 'row', wrap: 'wrap', gap: 'm' }, [
              createNode('View', 'results-summary', { gap: 's', flexBasis: 300, flexGrow: 1 }, [
                site.node,
                period.node,
                createNode('Card', 'results-status', { tone: 'subtle', compact: true }, [
                  createNode('Text', 'results-status-label', {
                    text: 'Overall Status',
                    variant: 'bodySmall',
                  }),
                  createNode(
                    'View',
                    'results-status-row',
                    { direction: 'row', align: 'center', gap: 's' },
                    [
                      createNode('Badge', 'results-status-badge', {
                        children: SITES[0]?.assessment,
                        color: SITES[0]?.assessmentColor,
                        variant: 'solid',
                        size: 'l',
                      }),
                      createNode('View', 'results-status-copy-box', { flex: 1 }, [
                        createNode('Text', 'results-status-copy', {
                          text: SITES[0]?.status,
                          variant: 'caption',
                        }),
                      ]),
                    ],
                  ),
                ]),
                evidence.node,
              ]),
              createNode('View', 'results-quality', { gap: 's', flexBasis: 300, flexGrow: 1 }, [
                createNode('Heading', 'results-measurements-title', {
                  text: 'Key Measurements',
                  level: 2,
                  size: 'h5',
                }),
                ...rows.map((row) => row.node),
              ]),
              createNode(
                'View',
                'results-trends',
                { when: false, gap: 's', flexBasis: 300, flexGrow: 1 },
                [
                  createNode('Heading', 'results-trends-title', {
                    text: 'pH trend',
                    level: 2,
                    size: 'h5',
                  }),
                  createNode('LineChart', 'results-chart', {
                    data: chartData(DEFAULT_SITE, PERIODS[1]),
                    height: 200,
                    yAxisLabel: 'pH',
                  }),
                  createNode('Text', 'results-trends-note', {
                    text: 'Demo field observations of pH for the selected site and period.',
                    variant: 'caption',
                    emphasis: 'muted',
                  }),
                ],
              ),
              createNode(
                'View',
                'results-insights',
                { when: false, gap: 's', flexBasis: 300, flexGrow: 1 },
                [
                  createNode('Card', 'results-modelled', {
                    title: 'Modelled runoff risk: low',
                    description:
                      'Modelled estimate · decision support only · not a verified pollution measurement.',
                    tone: 'outline',
                  }),
                ],
              ),
            ]),
            createNode('Text', 'results-updated', {
              text: 'Last updated Apr 24, 2026 · 10:30 AM · static demo data, not a live feed',
              variant: 'caption',
              emphasis: 'muted',
            }),
          ],
        ),
        dataLoaders: [
          {
            capability: 'api.urban-water-monitor.location.list',
            result: 'uwmResults.locations',
            input: { query: { kind: 'object', fields: { sort: literal('name') } } },
          },
          {
            capability: 'api.urban-water-monitor.environmental_observation.list',
            result: 'uwmResults.observations',
            input: {
              query: {
                kind: 'object',
                fields: {
                  'filter[location_id]': readState('uwmContext.locationId', 'riverside-park'),
                  sort: literal('-measured_at'),
                },
              },
            },
          },
        ],
      },
    },
    bindings: Object.assign(
      {},
      mode.bindings,
      period.bindings,
      site.bindings,
      createBinding('results-site-select', 'Select', {
        props: {
          value: readState('results.site', 'riverside-park'),
          options: {
            kind: 'fallback',
            value: {
              kind: 'project',
              source: {
                capability: 'api.urban-water-monitor.location.list',
                result: 'uwmResults.locations',
                path: 'data',
              },
              fields: { value: 'id', label: 'name' },
            },
            fallback: literal(SITES.map(({ value, label }) => ({ value, label }))),
          },
        },
        events: {
          valueChange: [
            createSetStateAction('results.site', {
              capability: 'select.valueChange',
              path: 'payload.value',
            }),
            createSetStateAction('uwmContext.locationId', {
              capability: 'select.valueChange',
              path: 'payload.value',
            }),
          ],
        },
      }),
      source.bindings,
      filterToggle.bindings,
      evidence.bindings,
      createBinding('results-filter', 'View', {
        props: { when: readState('results.showFilter', false) },
      }),
      createBinding('results-status-badge', 'Badge', {
        props: { children: siteField('assessment'), color: siteField('assessmentColor') },
      }),
      createBinding('results-status-copy', 'Text', { props: { text: siteField('status') } }),
      createBinding('results-quality', 'View', { props: { when: showsMode('quality') } }),
      createBinding('results-trends', 'View', { props: { when: showsMode('trends') } }),
      createBinding('results-insights', 'View', { props: { when: showsMode('insights') } }),
      createBinding('results-chart', 'LineChart', {
        props: {
          data: createLookup(
            readState('results.site', 'riverside-park'),
            SITES.map(
              (option) =>
                [
                  option.value,
                  createLookup(
                    readState('results.period', '30d'),
                    PERIODS.map((item) => [item.value, literal(chartData(option, item))] as const),
                    chartData(option, PERIODS[1]),
                  ),
                ] as const,
            ),
            chartData(DEFAULT_SITE, PERIODS[1]),
          ),
        },
      }),
      ...rows.map((row) => row.bindings),
    ),
  };
}

/*** Show one results panel for the selected mode. */
function showsMode(mode: 'quality' | 'trends' | 'insights'): BindingExpression {
  return createLookup(
    readState('results.mode', 'quality'),
    [
      ['quality', literal(mode === 'quality')],
      ['trends', literal(mode === 'trends')],
      ['insights', literal(mode === 'insights')],
    ],
    mode === 'quality',
  );
}

/*** Summarize one monitoring site's readings for the Results screen. */
function toResultSite(site: DemoSite) {
  const checks = MEASUREMENTS.map(({ key }) => isWithinRange(site, key));
  const assessment = checks.includes(false)
    ? { assessment: 'Attention', status: 'A measured value is outside the target range' }
    : checks.includes(undefined)
      ? {
          assessment: 'Incomplete',
          status: 'Measured values within target range; some were not measured',
        }
      : { assessment: 'Good', status: 'Within target range' };
  return {
    value: site.id,
    label: site.name,
    currentPh: site.ph ?? 7,
    ph: formatReading(site, 'ph'),
    turbidity: formatReading(site, 'turbidity'),
    oxygen: formatReading(site, 'oxygen'),
    nitrate: formatReading(site, 'nitrate'),
    ...assessment,
    assessmentColor: assessment.assessment === 'Good' ? 'success' : 'warning',
  };
}

/*** Resolve one measurement, status or assessment for the selected site. */
function siteField(
  field: 'assessment' | 'assessmentColor' | 'status' | (typeof MEASUREMENTS)[number]['key'],
): BindingExpression {
  return createLookup(
    readState('results.site', 'riverside-park'),
    SITES.map((site) => [site.value, literal(site[field])] as const),
    SITES[0]?.[field] ?? '',
  );
}

/*** Say whether the selected site's reading is inside its reference range. */
function rangeState(key: (typeof MEASUREMENTS)[number]['key']) {
  const states = DEMO_SITES.filter((site) => site.kind === 'monitoring').map(
    (site) => [site.id, isWithinRange(site, key) !== false] as const,
  );
  return {
    children: createLookup(
      readState('results.site', 'riverside-park'),
      states.map(([id, within]) => [id, literal(within ? 'OK' : 'High')] as const),
      'OK',
    ),
    color: createLookup(
      readState('results.site', 'riverside-park'),
      states.map(([id, within]) => [id, literal(within ? 'success' : 'warning')] as const),
      'success',
    ),
  };
}

/*** Project one site's demo history onto the chart contract. */
function chartData(site: Pick<ResultSite, 'currentPh'>, period: (typeof PERIODS)[number]) {
  const offsets = PH_OFFSETS[period.value];
  return period.points.map((x, index) => ({
    x,
    y: Math.round((site.currentPh + (offsets[index] ?? 0)) * 10) / 10,
  }));
}

/*** Create one compact measurement row with value, range and provenance. */
function createMeasurementRow(measurement: (typeof MEASUREMENTS)[number]): {
  readonly node: UiNode;
  readonly bindings: ComponentDataBindingRegistry;
} {
  const id = `results-${measurement.key}`;
  return {
    node: createNode('View', id, {}, [
      createNode('View', `${id}-row`, { direction: 'row', align: 'center', gap: 's', py: 'xs' }, [
        createNode('View', `${id}-name`, { flex: 1 }, [
          createNode('Text', `${id}-label`, { text: measurement.label, weight: 'medium' }),
          createNode('Text', `${id}-provenance`, {
            text: measurement.provenance,
            variant: 'caption',
            emphasis: 'muted',
          }),
        ]),
        createNode('View', `${id}-reading`, { flex: 1 }, [
          createNode('Text', `${id}-value`, {
            text: SITES[0]?.[measurement.key],
            weight: 'bold',
          }),
          createNode('Text', `${id}-range`, {
            text: `Target ${measurement.range}`,
            variant: 'caption',
          }),
        ]),
        createNode('View', `${id}-state`, {}, [
          createNode('Badge', `${id}-badge`, {
            children: 'OK',
            color: 'success',
            variant: 'soft',
            size: 's',
          }),
        ]),
      ]),
      createNode('Divider', `${id}-divider`),
    ]),
    bindings: {
      ...createBinding(id, 'View', {
        props: {
          when: createLookup(
            readState('results.source', 'all'),
            ['field', 'sensor', 'laboratory'].map(
              (source) => [source, literal(source === measurement.source)] as const,
            ),
            true,
          ),
        },
      }),
      ...createBinding(`${id}-value`, 'Text', { props: { text: siteField(measurement.key) } }),
      ...createBinding(`${id}-badge`, 'Badge', { props: rangeState(measurement.key) }),
      ...createBinding(`${id}-state`, 'View', {
        props: {
          when: createLookup(
            siteField(measurement.key),
            [['No measurement', literal(false)]],
            true,
          ),
        },
      }),
    },
  };
}
