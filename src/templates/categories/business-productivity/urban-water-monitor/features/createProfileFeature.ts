import type {
  BindingExpression,
  ComponentDataBindingRegistry,
  ScreenRegistry,
  UiNode,
} from '@ankhorage/contracts';
import type { AuthFlowConfig } from '@ankhorage/contracts/auth';

import { createBinding } from '../utils/createBinding.js';
import { createDetailHeader } from '../utils/createDetailHeader.js';
import { createHeader } from '../utils/createHeader.js';
import { createLookup } from '../utils/createLookup.js';
import { createNavigateAction } from '../utils/createNavigateAction.js';
import { createNode } from '../utils/createNode.js';
import { createPage } from '../utils/createPage.js';
import { createPressAction } from '../utils/createPressAction.js';
import { createSetStateAction } from '../utils/createSetStateAction.js';
import { literal } from '../utils/literal.js';
import { readState } from '../utils/readState.js';

const ENTRIES = [
  {
    id: 'profile-project-access',
    label: 'Project access',
    icon: 'reports',
    route: '/profile/project-access',
  },
  {
    id: 'profile-official-sources',
    label: 'Official data sources',
    icon: 'reports',
    route: '/data/official',
  },
  { id: 'profile-reports', label: 'Reports', icon: 'reports', route: '/profile/reports' },
  { id: 'profile-saved', label: 'Demo Locations', icon: 'pin', route: '/profile/locations' },
  { id: 'profile-events', label: 'Events', icon: 'calendar', route: '/events' },
  { id: 'profile-campaigns', label: 'Campaigns', icon: 'campaigns', route: '/campaigns' },
  { id: 'profile-data', label: 'Data sources', icon: 'reports', route: '/data' },
  { id: 'profile-monitoring', label: 'Event monitoring', icon: 'calendar', route: '/monitoring' },
  { id: 'profile-catchments', label: 'Catchments', icon: 'pin', route: '/catchments' },
  { id: 'profile-science', label: 'Scientific workflows', icon: 'sample', route: '/science' },
  {
    id: 'profile-notifications',
    label: 'Notifications',
    icon: 'bell',
    route: '/profile/notifications',
  },
  {
    id: 'profile-preferences',
    label: 'Preferences',
    icon: 'preferences',
    route: '/profile/preferences',
  },
  { id: 'profile-help', label: 'Help & Support', icon: 'help', route: '/profile/help' },
  { id: 'profile-about', label: 'About', icon: 'about', route: '/profile/about' },
] as const;

/*** Build the profile, its settings list and every destination that list opens. */
export function createProfileFeature(flow: AuthFlowConfig): {
  readonly screens: ScreenRegistry;
  readonly bindings: ComponentDataBindingRegistry;
  readonly routes: readonly {
    name: string;
    path: string;
    expoRouterPath: string;
    screenId: string;
  }[];
} {
  const settings = createPressAction({
    type: 'IconButton',
    id: 'profile-settings',
    props: { iconName: 'settings-outline', label: 'Open preferences', variant: 'ghost' },
    actions: [createNavigateAction('/profile/preferences')],
  });
  const signOut = createPressAction({
    type: 'Button',
    id: 'profile-sign-out',
    props: { children: 'Sign out', variant: 'outline' },
    actions: [
      { target: { capability: 'auth.signOut', result: 'uwm.auth.signOut' } },
      {
        target: {
          capability: 'navigator.navigate',
          input: { route: literal(`/${flow.signOutRoute}`) },
        },
        when: {
          source: { capability: 'auth.signOut', result: 'uwm.auth.signOut' },
          operator: 'exists',
        },
      },
    ],
  });
  const entries = ENTRIES.map((entry) =>
    createListEntry(entry.id, entry.label, entry.icon, entry.route),
  );
  const pages = [
    createReportsPage(),
    createLocationsPage(),
    createNotificationsPage(),
    createPreferencesPage(),
    createInfoPage('profile-help', 'Help & Support', [
      'Use Report to record an observation, issue or sample, then review and queue it.',
      'This starter has no support service: nothing you enter leaves the app.',
    ]),
    createInfoPage('profile-about', 'About', [
      'Urban Water Monitor is a portable Ankhorage starter template with deterministic demo data.',
      'Field observations, sensor measurements, laboratory results and modelled estimates are labelled separately.',
    ]),
  ];
  return {
    screens: {
      profile: createPage(
        { id: 'profile', title: 'More', description: 'Navigation and account actions.' },
        [
          createHeader('profile', 'More', settings.node),
          createNode('Grid', 'profile-layout', { minItemWidth: 300, gap: 'm' }, [
            createNode('View', 'profile-overview', { gap: 'm' }, [
              createNode('Text', 'profile-account-note', {
                text: 'Account access is managed by your organisation.',
                variant: 'bodySmall',
              }),
              signOut.node,
              createNode('Text', 'profile-sign-out-status', {
                text: 'Use Sign out to end your session.',
                variant: 'caption',
              }),
              createNode('Card', 'profile-callout', { tone: 'subtle', compact: true }, [
                createNode(
                  'View',
                  'profile-callout-row',
                  { direction: 'row', align: 'center', gap: 's' },
                  [
                    createNode('View', 'profile-callout-copy', { flex: 1 }, [
                      createNode('Text', 'profile-callout-text', {
                        text: 'Cleaner water\ngreener tomorrows.',
                        weight: 'semiBold',
                        color: 'primary',
                      }),
                    ]),
                    createNode('Icon', 'profile-callout-leaf', {
                      source: { mediaId: 'uwm-icon-leaf' },
                      size: 36,
                    }),
                  ],
                ),
              ]),
            ]),
            createNode(
              'View',
              'profile-menu',
              {},
              entries.map((entry) => entry.node),
            ),
          ]),
        ],
      ),
      ...Object.fromEntries(pages.map(({ screen }) => [screen.id, screen])),
    },
    bindings: Object.assign(
      {},
      settings.bindings,
      signOut.bindings,
      {
        'profile-sign-out-status': {
          componentId: 'profile-sign-out-status',
          componentType: 'Text',
          props: {
            text: {
              value: {
                kind: 'lookup',
                source: {
                  capability: 'auth.signOut',
                  result: 'uwm.auth.signOut',
                  path: 'authenticated',
                },
                cases: [{ key: false, value: literal('Signed out.') }],
                fallback: literal('Use Sign out to end your session.'),
              },
              loading: { state: 'loading', value: literal('Signing out…') },
              error: { state: 'error', value: literal('Sign-out failed. Please try again.') },
            },
          },
        },
      },
      ...entries.map((entry) => entry.bindings),
      ...pages.map((page) => page.bindings),
    ),
    routes: [
      ['reports', 'profile-reports-page'],
      ['locations', 'profile-locations'],
      ['notifications', 'profile-notifications'],
      ['preferences', 'profile-preferences-page'],
      ['help', 'profile-help'],
      ['about', 'profile-about'],
    ].map(([segment = '', screenId = '']) => ({
      name: screenId,
      path: `/profile/${segment}`,
      expoRouterPath: `profile/${segment}`,
      screenId,
    })),
  };
}

/*** Create the disclosure chevron shared by list rows. */
function createChevron(id: string): UiNode {
  return createNode('Icon', id, { source: { mediaId: 'uwm-icon-chevron' }, size: 18 });
}

/*** Create one pressable settings row with a leading icon and chevron. */
function createListEntry(id: string, label: string, icon: string, route: string) {
  const press = createPressAction({
    type: 'Pressable',
    id,
    props: { accessibilityLabel: label },
    actions: [createNavigateAction(route)],
    children: [
      createNode('View', `${id}-row`, { direction: 'row', align: 'center', gap: 'm', py: 's' }, [
        createNode('Icon', `${id}-icon`, { source: { mediaId: `uwm-icon-${icon}` }, size: 20 }),
        createNode('View', `${id}-copy`, { flex: 1 }, [
          createNode('Text', `${id}-label`, { text: label }),
        ]),
        createChevron(`${id}-chevron`),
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

/*** List reports returned by the declared internal report operation. */
function createReportsPage() {
  const header = createDetailHeader('profile-reports-page', 'Reports', '/profile');
  const results = createPressAction({
    type: 'Button',
    id: 'profile-reports-results',
    props: { children: 'View water quality results', variant: 'soft', size: 'l' },
    actions: [createNavigateAction('/results')],
  });
  const reports: BindingExpression = {
    kind: 'fallback' as const,
    value: {
      capability: 'api.urban-water-monitor.report.list',
      result: 'uwmProfile.reports',
      path: 'data',
    },
    fallback: literal([]),
  };
  return {
    screen: {
      ...createPage(
        {
          id: 'profile-reports-page',
          title: 'Reports',
          description: 'Reports returned by the configured internal data operation.',
        },
        [
          header.node,
          {
            ...createNode('View', 'profile-queue', { gap: 's' }, [
              createNode('Card', 'profile-queued-report', { compact: true }),
            ]),
            repeat: { source: reports, itemAlias: 'report' },
          },
          createNode('View', 'profile-queue-empty', { when: true }, [
            createNode('EmptyState', 'profile-queue-empty-state', {
              title: 'No reports yet',
              description: 'Saved reports appear here after the service returns them.',
            }),
          ]),
          createNode('Text', 'profile-reports-status', {
            text: 'Loading reports…',
            variant: 'caption',
            emphasis: 'muted',
          }),
          results.node,
        ],
      ),
      dataLoaders: [
        {
          capability: 'api.urban-water-monitor.report.list',
          result: 'uwmProfile.reports',
          input: { query: { kind: 'object', fields: { sort: literal('-id') } } },
        },
      ],
    },
    bindings: {
      ...header.bindings,
      ...results.bindings,
      ...createBinding('profile-queued-report', 'Card', {
        props: {
          title: { capability: 'context.report', path: 'title' },
          eyebrow: { capability: 'context.report', path: 'audience_role' },
          description: { capability: 'context.report', path: 'status' },
        },
      }),
      ...createBinding('profile-queue-empty', 'View', {
        props: {
          when: createLookup(
            { kind: 'transform', value: reports, transforms: ['length'] },
            [[0, literal(true)]],
            false,
          ),
        },
      }),
      'profile-reports-status': {
        componentId: 'profile-reports-status',
        componentType: 'Text',
        props: {
          text: {
            value: {
              kind: 'string',
              parts: [
                { kind: 'transform', value: reports, transforms: ['length'] },
                literal(' reports loaded'),
              ],
            },
            loading: { state: 'loading', value: literal('Loading reports…') },
            empty: { state: 'empty', value: literal('No saved reports.') },
            error: { state: 'error', value: literal('Reports could not be loaded.') },
          },
        },
      },
    } satisfies ComponentDataBindingRegistry,
  };
}

/*** Offer the saved demo sites as explicitly labelled demonstration shortcuts. */
function createLocationsPage() {
  const header = createDetailHeader('profile-locations', 'Demo Locations', '/profile');
  const sites = [
    ['riverside-park', 'Riverside Park'],
    ['canal-lock', 'Canal Lock'],
  ].map(([value, label]) =>
    createPressAction({
      type: 'Button',
      id: `profile-location-${value}`,
      props: { children: `${label} results`, variant: 'soft', size: 'l' },
      actions: [
        createSetStateAction('results.site', literal(value ?? '')),
        createNavigateAction('/results'),
      ],
    }),
  );
  return {
    screen: createPage(
      {
        id: 'profile-locations',
        title: 'Demo Locations',
        description: 'Explicit demonstration monitoring sites.',
      },
      [header.node, ...sites.map((site) => site.node)],
    ),
    bindings: Object.assign({}, header.bindings, ...sites.map((site) => site.bindings)),
  };
}

/*** Create one state-backed switch. */
function createPreferenceSwitch(id: string, path: string, label: string, initial: boolean) {
  return {
    node: createNode('Switch', id, { children: label, checked: initial }),
    bindings: createBinding(id, 'Switch', {
      props: { checked: readState(path, initial) },
      events: {
        checkedChange: [
          createSetStateAction(path, {
            capability: 'switch.checkedChange',
            path: 'payload.checked',
          }),
        ],
      },
    }),
  };
}

/*** Keep notification choices locally and say that nothing is delivered. */
function createNotificationsPage() {
  const header = createDetailHeader('profile-notifications', 'Notifications', '/profile');
  const switches = [
    createPreferenceSwitch('notify-events', 'notifications.events', 'Event reminders', true),
    createPreferenceSwitch('notify-issues', 'notifications.issues', 'Nearby issues', false),
  ];
  return {
    screen: createPage(
      {
        id: 'profile-notifications',
        title: 'Notifications',
        description: 'Local notification choices.',
      },
      [
        header.node,
        ...switches.map((item) => item.node),
        createNode('Text', 'notify-note', {
          text: 'These choices last for this app session. No notification service is configured, so nothing is delivered.',
          variant: 'caption',
          emphasis: 'muted',
        }),
      ],
    ),
    bindings: Object.assign({}, header.bindings, ...switches.map((item) => item.bindings)),
  };
}

/*** Expose appearance and privacy controls that have a real local effect. */
function createPreferencesPage() {
  const header = createDetailHeader('profile-preferences-page', 'Preferences', '/profile');
  const location = createPreferenceSwitch(
    'privacy-location',
    'privacy.shareLocation',
    'Include location in saved reports',
    true,
  );
  const clear = createPressAction({
    type: 'Button',
    id: 'privacy-clear',
    props: { children: 'Clear local capture draft', variant: 'outline', color: 'danger' },
    actions: [
      createSetStateAction('capture.type', literal('')),
      createSetStateAction('capture.notes', literal('')),
      createSetStateAction('capture.photos', literal([])),
    ],
  });
  return {
    screen: createPage(
      {
        id: 'profile-preferences-page',
        title: 'Preferences',
        description: 'Appearance and privacy.',
      },
      [
        header.node,
        createNode('Heading', 'preferences-appearance', {
          text: 'Appearance',
          level: 2,
          size: 'h5',
        }),
        createNode('ThemeModeToggle', 'preferences-theme'),
        createNode('Heading', 'preferences-privacy', {
          text: 'Privacy and data',
          level: 2,
          size: 'h5',
        }),
        location.node,
        clear.node,
      ],
    ),
    bindings: { ...header.bindings, ...location.bindings, ...clear.bindings },
  };
}

/*** Create a static help or about page. */
function createInfoPage(id: string, title: string, paragraphs: readonly string[]) {
  const header = createDetailHeader(id, title, '/profile');
  return {
    screen: createPage({ id, title, description: title }, [
      header.node,
      ...paragraphs.map((text, index) => createNode('Text', `${id}-copy-${index}`, { text })),
    ]),
    bindings: header.bindings,
  };
}
