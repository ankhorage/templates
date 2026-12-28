import type {
  BindingExpression,
  ComponentDataBindingRegistry,
  ScreenRegistry,
  UiNode,
} from '@ankhorage/contracts';

import { createBinding } from '../utils/createBinding.js';
import { createControl } from '../utils/createControl.js';
import { createHeader } from '../utils/createHeader.js';
import { createLookup } from '../utils/createLookup.js';
import { createNode } from '../utils/createNode.js';
import { createPage } from '../utils/createPage.js';
import { createPressAction } from '../utils/createPressAction.js';
import { createSetStateAction } from '../utils/createSetStateAction.js';
import { createSiteRouteAction } from '../utils/createSiteRouteAction.js';
import { literal } from '../utils/literal.js';
import { readState } from '../utils/readState.js';

const PERIODS = [
  { value: '7d', label: '7 Days', points: ['Apr 18', 'Apr 20', 'Apr 22', 'Apr 24'] },
  { value: '30d', label: '30 Days', points: ['Mar 27', 'Apr 3', 'Apr 10', 'Apr 17', 'Apr 24'] },
  { value: '3m', label: '3 Months', points: ['Feb', 'Mar', 'Apr'] },
] as const;

/*** Read live observation rows without falling back to the demonstration dataset. */
function liveObservations(): BindingExpression {
  return {
    kind: 'fallback',
    value: {
      capability: 'api.urban-water-monitor.environmental_observation.list',
      result: 'uwmResults.observations',
      path: 'data',
    },
    fallback: literal([]),
  };
}

/*** Project configured locations into the selected-site options. */
function liveLocationOptions(): BindingExpression {
  return {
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
    fallback: literal([]),
  };
}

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
    initial: '',
    props: {
      label: 'Monitoring site',
      leadingIcon: { mediaId: 'uwm-icon-drop' },
      options: [],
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
                        children: 'Loading',
                        color: 'neutral',
                        variant: 'solid',
                        size: 'l',
                      }),
                      createNode('View', 'results-status-copy-box', { flex: 1 }, [
                        createNode('Text', 'results-status-copy', {
                          text: 'Configured observations for the selected location.',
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
                {
                  ...createNode('Card', 'results-observation', { compact: true }),
                  repeat: { source: liveObservations(), itemAlias: 'observation', keyPath: 'id' },
                },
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
                    data: [],
                    height: 200,
                    yAxisLabel: 'pH',
                  }),
                  createNode('Text', 'results-trends-note', {
                    text: 'Configured observations for the selected location and period.',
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
              text: 'Loading configured observations…',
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
                  'filter[location_id]': readState('uwmContext.locationId', ''),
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
          value: readState('results.site', ''),
          options: liveLocationOptions(),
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
      {
        'results-status-badge': {
          componentId: 'results-status-badge',
          componentType: 'Badge',
          props: {
            children: {
              value: createLookup(
                { kind: 'transform', value: liveObservations(), transforms: ['length'] },
                [[0, literal('No data')]],
                'Loaded',
              ),
              loading: { state: 'loading', value: literal('Loading') },
              empty: { state: 'empty', value: literal('No data') },
              error: { state: 'error', value: literal('Unavailable') },
            },
            color: { value: literal('neutral') },
          },
        },
        'results-status-copy': {
          componentId: 'results-status-copy',
          componentType: 'Text',
          props: {
            text: {
              value: literal('Configured observations for the selected location.'),
              loading: { state: 'loading', value: literal('Loading configured observations…') },
              empty: {
                state: 'empty',
                value: literal('No configured observations for this location.'),
              },
              error: {
                state: 'error',
                value: literal('Configured observations could not be loaded.'),
              },
            },
          },
        },
      },
      createBinding('results-quality', 'View', { props: { when: showsMode('quality') } }),
      createBinding('results-trends', 'View', { props: { when: showsMode('trends') } }),
      createBinding('results-insights', 'View', { props: { when: showsMode('insights') } }),
      createBinding('results-chart', 'LineChart', {
        props: {
          data: {
            kind: 'project',
            source: liveObservations(),
            fields: { x: 'measured_at', y: 'value' },
          },
        },
      }),
      createBinding('results-observation', 'Card', {
        props: {
          title: { capability: 'context.observation', path: 'parameter' },
          eyebrow: { capability: 'context.observation', path: 'evidence_class' },
          description: {
            kind: 'string',
            parts: [
              { capability: 'context.observation', path: 'value' },
              literal(' '),
              { capability: 'context.observation', path: 'unit' },
            ],
          },
        },
      }),
      {
        'results-updated': {
          componentId: 'results-updated',
          componentType: 'Text',
          props: {
            text: {
              value: {
                kind: 'string',
                parts: [
                  { kind: 'transform', value: liveObservations(), transforms: ['length'] },
                  literal(' configured observations'),
                ],
              },
              loading: { state: 'loading', value: literal('Loading configured observations…') },
              empty: {
                state: 'empty',
                value: literal('No configured observations are available.'),
              },
              error: {
                state: 'error',
                value: literal('Configured observations could not be loaded.'),
              },
            },
          },
        },
      },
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
