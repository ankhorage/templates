import type {
  BindingExpression,
  ComponentDataBindingRegistry,
  EventBinding,
  ScreenRegistry,
  UiNode,
} from '@ankhorage/contracts';

import { createBinding } from '../utils/createBinding.js';
import { createDetailHeader } from '../utils/createDetailHeader.js';
import { createLookup } from '../utils/createLookup.js';
import { createNavigateAction } from '../utils/createNavigateAction.js';
import { createNode } from '../utils/createNode.js';
import { createPage } from '../utils/createPage.js';
import { createPressAction } from '../utils/createPressAction.js';
import { createSetStateAction } from '../utils/createSetStateAction.js';
import { literal } from '../utils/literal.js';
import { readState } from '../utils/readState.js';
import { summarizeDemoSites } from '../utils/summarizeDemoSites.js';

const SUMMARY = summarizeDemoSites();

/*** Read one collection returned by a dashboard loader without substituting demonstration records. */
function loadedRows(capability: `${string}.${string}`, result: string): BindingExpression {
  return {
    kind: 'fallback',
    value: { capability, result, path: 'data' },
    fallback: literal([]),
  };
}

const ACTIVITIES = [
  {
    id: 'sample',
    icon: 'sample',
    color: 'primary',
    title: 'Water quality sample',
    place: 'Riverside Park',
    age: '2h ago',
    trust: 'Demo record of a sample; values are illustrative.',
    actions: [
      createSetStateAction('results.site', literal('riverside-park')),
      createNavigateAction('/results'),
    ],
  },
  {
    id: 'issue',
    icon: 'warning',
    color: 'danger',
    title: 'Issue reported',
    place: 'Storm drain overflow',
    age: '5h ago',
    trust: 'Demo field observation — not a confirmed pollution result.',
    actions: [createNavigateAction('/map/stormwater-outfall')],
  },
  {
    id: 'clean-up',
    icon: 'participants',
    color: 'primary',
    title: 'Community clean-up',
    place: 'Riverside Park',
    age: '1d ago',
    trust: 'Demo community event.',
    actions: [createNavigateAction('/events/riverside-clean-up')],
  },
] as const;

/*** Build the dashboard overview and the full recent-activity list it links to. */
export function createDashboardFeature(): {
  readonly screens: ScreenRegistry;
  readonly bindings: ComponentDataBindingRegistry;
  readonly routes: readonly { name: string; path: string; screenId: string }[];
} {
  const health = createHealthCard();
  const kpis = createKpis();
  const viewAll = createPressAction({
    type: 'Button',
    id: 'dashboard-view-all',
    props: { children: 'View all', variant: 'ghost', size: 's' },
    actions: [createNavigateAction('/activity')],
  });
  const recent = ACTIVITIES.map((activity) => createActivityRow('dashboard', activity));
  const history = ACTIVITIES.map((activity) => createActivityRow('activity', activity));
  const header = createDetailHeader('activity', 'Recent Activity', '/');
  return {
    screens: {
      dashboard: {
        ...createPage(
          {
            id: 'dashboard',
            title: 'Good morning, Taylor',
            description: 'Operational summary of the local demo dataset.',
          },
          [
            createNode('View', 'dashboard-greeting', { gap: 'xs' }, [
              createNode(
                'View',
                'dashboard-greeting-row',
                { direction: 'row', align: 'center', gap: 's' },
                [
                  createNode('Heading', 'dashboard-title', {
                    text: 'Good morning, Taylor',
                    level: 1,
                    size: 'h3',
                  }),
                  createNode('Icon', 'dashboard-sun', {
                    source: { mediaId: 'uwm-icon-sun' },
                    size: 22,
                    color: 'warning',
                  }),
                ],
              ),
              createNode('Text', 'dashboard-lead', {
                text: 'Clean water. Stronger cities.',
                variant: 'bodySmall',
                emphasis: 'muted',
              }),
            ]),
            createNode('Text', 'dashboard-live-locations', {
              text: 'Loading configured locations…',
              variant: 'caption',
              emphasis: 'muted',
            }),
            health.node,
            createNode(
              'View',
              'dashboard-kpis',
              { direction: 'row', gap: 's', align: 'stretch' },
              kpis.map((kpi) => kpi.node),
            ),
            createNode(
              'View',
              'dashboard-activity-header',
              { direction: 'row', align: 'center', justify: 'space-between', gap: 's' },
              [
                createNode('Heading', 'dashboard-activity', {
                  text: 'Recent Activity',
                  level: 2,
                  size: 'h5',
                }),
                viewAll.node,
              ],
            ),
            createNode(
              'View',
              'dashboard-activity-list',
              {},
              recent.map((row) => row.node),
            ),
          ],
        ),
        dataLoaders: [
          {
            capability: 'api.urban-water-monitor.location.list',
            result: 'uwmDashboard.locations',
            input: { query: { kind: 'object', fields: { sort: literal('name') } } },
          },
          {
            capability: 'api.urban-water-monitor.environmental_observation.list',
            result: 'uwmDashboard.observations',
            input: { query: { kind: 'object', fields: { sort: literal('-measured_at') } } },
          },
          {
            capability: 'api.urban-water-monitor.event.list',
            result: 'uwmDashboard.events',
            input: { query: { kind: 'object', fields: { sort: literal('-started_at') } } },
          },
          {
            capability: 'api.urban-water-monitor.campaign.list',
            result: 'uwmDashboard.campaigns',
            input: { query: { kind: 'object', fields: { sort: literal('name') } } },
          },
        ],
      },
      activity: createPage(
        { id: 'activity', title: 'Recent Activity', description: 'All demo activity records.' },
        [header.node, ...history.map((row) => row.node)],
      ),
    },
    bindings: Object.assign(
      {},
      health.bindings,
      viewAll.bindings,
      header.bindings,
      ...kpis.map((kpi) => kpi.bindings),
      ...recent.map((row) => row.bindings),
      ...history.map((row) => row.bindings),
      {
        'dashboard-live-locations': {
          componentId: 'dashboard-live-locations',
          componentType: 'Text',
          props: {
            text: {
              value: {
                kind: 'string',
                parts: [
                  {
                    kind: 'transform',
                    value: loadedRows(
                      'api.urban-water-monitor.location.list',
                      'uwmDashboard.locations',
                    ),
                    transforms: ['length'],
                  },
                  literal(' locations · '),
                  {
                    kind: 'transform',
                    value: loadedRows(
                      'api.urban-water-monitor.environmental_observation.list',
                      'uwmDashboard.observations',
                    ),
                    transforms: ['length'],
                  },
                  literal(' observations · '),
                  {
                    kind: 'transform',
                    value: loadedRows('api.urban-water-monitor.event.list', 'uwmDashboard.events'),
                    transforms: ['length'],
                  },
                  literal(' events · '),
                  {
                    kind: 'transform',
                    value: loadedRows(
                      'api.urban-water-monitor.campaign.list',
                      'uwmDashboard.campaigns',
                    ),
                    transforms: ['length'],
                  },
                  literal(' campaigns'),
                ],
              },
              loading: { state: 'loading', value: literal('Loading configured locations…') },
              empty: { state: 'empty', value: literal('No configured locations are available.') },
              error: {
                state: 'error',
                value: literal('Configured locations could not be loaded.'),
              },
            },
          },
        },
      },
    ),
    routes: [{ name: 'activity', path: '/activity', screenId: 'activity' }],
  };
}

/*** Create the city health card: gradient score ring, basis and an expandable explanation. */
function createHealthCard(): {
  readonly node: UiNode;
  readonly bindings: ComponentDataBindingRegistry;
} {
  const info = createPressAction({
    type: 'IconButton',
    id: 'dashboard-health-info',
    props: {
      iconName: 'information-circle-outline',
      label: 'Explain the city water health score',
      variant: 'ghost',
      size: 's',
    },
    actions: [
      createSetStateAction(
        'dashboard.showBasis',
        createLookup(readState('dashboard.showBasis', false), [[true, literal(false)]], true),
      ),
    ],
  });
  return {
    node: createNode('Card', 'dashboard-health', { compact: true }, [
      createNode(
        'View',
        'dashboard-health-header',
        { direction: 'row', align: 'center', justify: 'space-between' },
        [
          createNode('Heading', 'dashboard-health-title', {
            text: 'City Water Health',
            level: 2,
            size: 'h6',
          }),
          info.node,
        ],
      ),
      createNode('View', 'dashboard-health-body', { align: 'center', gap: 's' }, [
        createNode('ProgressRing', 'dashboard-score', {
          value: SUMMARY.score,
          max: 100,
          centerValue: String(SUMMARY.score),
          centerLabel: 'Good',
          gradient: { colors: ['primary', 'success'] },
          size: 148,
          thickness: 12,
          accessibilityLabel: 'City water health demo score',
          accessibilityValueText: `${SUMMARY.score} of 100, Good`,
        }),
        createNode('Text', 'dashboard-score-basis', {
          text: `Based on ${SUMMARY.monitoringSites} monitoring sites · demo data`,
          variant: 'caption',
          emphasis: 'muted',
          align: 'center',
        }),
      ]),
      createNode('View', 'dashboard-basis', { when: false }, [
        createNode('Text', 'dashboard-basis-text', {
          text: `Illustrative score: the mean of fixed demo site scores. ${SUMMARY.withinRangePercent}% of ${SUMMARY.readings} demo readings lie within reference ranges. No live water-quality assessment is calculated, and this is not a compliance statement.`,
          variant: 'caption',
        }),
      ]),
    ]),
    bindings: {
      ...info.bindings,
      ...createBinding('dashboard-basis', 'View', {
        props: { when: readState('dashboard.showBasis', false) },
      }),
    },
  };
}

/*** Create the three aligned summary cards, each opening the records it counts. */
function createKpis() {
  return [
    createKpi('dashboard-sites', {
      icon: 'drop',
      color: 'primary',
      value: String(SUMMARY.monitoringSites),
      label: 'Sites\nMonitored',
      actions: [
        createSetStateAction('map.filter', literal('monitoring')),
        createNavigateAction('/map'),
      ],
    }),
    createKpi('dashboard-issues', {
      icon: 'warning',
      color: 'warning',
      value: String(SUMMARY.openIssues),
      label: 'Open\nIssues',
      actions: [
        createSetStateAction('map.filter', literal('issues')),
        createNavigateAction('/map'),
      ],
    }),
    createKpi('dashboard-standards', {
      icon: 'leaf',
      color: 'success',
      value: `${SUMMARY.withinRangePercent}%`,
      label: 'Within\nStandards',
      actions: [createNavigateAction('/results')],
    }),
  ];
}

/*** Create one icon-bearing summary card. */
function createKpi(
  id: string,
  input: {
    readonly icon: string;
    readonly color: string;
    readonly value: string;
    readonly label: string;
    readonly actions: readonly EventBinding[];
  },
) {
  return {
    node: createNode('Card', id, { compact: true, flex: 1 }, [
      createNode('View', `${id}-body`, { align: 'center', gap: 'xs' }, [
        createNode('Icon', `${id}-icon`, {
          source: { mediaId: `uwm-icon-${input.icon}` },
          size: 22,
          color: input.color,
        }),
        createNode('Heading', `${id}-value`, { text: input.value, level: 3, size: 'h4' }),
        createNode('Text', `${id}-label`, {
          text: input.label,
          variant: 'caption',
          align: 'center',
        }),
      ]),
    ]),
    bindings: createBinding(id, 'Card', { events: { press: input.actions } }),
  };
}

/*** Create one pressable activity row; the full list also states each record's trust class. */
function createActivityRow(scope: 'activity' | 'dashboard', activity: (typeof ACTIVITIES)[number]) {
  const id = `${scope}-activity-${activity.id}`;
  const press = createPressAction({
    type: 'Pressable',
    id,
    props: { accessibilityLabel: `${activity.title}, ${activity.place}, ${activity.age}` },
    actions: activity.actions,
    children: [
      createNode('View', `${id}-row`, { direction: 'row', align: 'center', gap: 'm', py: 's' }, [
        createNode('Surface', `${id}-badge`, { variant: 'subtle', radius: 'full' }, [
          createNode('View', `${id}-badge-center`, { p: 's' }, [
            createNode('Icon', `${id}-icon`, {
              source: { mediaId: `uwm-icon-${activity.icon}` },
              size: 20,
              color: activity.color,
            }),
          ]),
        ]),
        createNode('View', `${id}-copy`, { flex: 1 }, [
          createNode('Text', `${id}-title`, { text: activity.title, weight: 'semiBold' }),
          createNode('Text', `${id}-place`, {
            text: scope === 'activity' ? `${activity.place} · ${activity.trust}` : activity.place,
            variant: 'caption',
            emphasis: 'muted',
          }),
        ]),
        createNode('Text', `${id}-age`, {
          text: activity.age,
          variant: 'caption',
          emphasis: 'muted',
        }),
      ]),
    ],
  });
  return {
    node: createNode('View', `${id}-entry`, {}, [
      press.node,
      createNode('Divider', `${id}-divider`),
    ]),
    bindings: press.bindings,
  };
}
