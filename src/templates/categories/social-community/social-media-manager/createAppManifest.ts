import type {
  AppManifest,
  BindingExpression,
  BindingInputMap,
  BindingValue,
  ComponentDataBindingRegistry,
  EventBinding,
  InternalRestApiDefinition,
  UiNode,
} from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';

import { createValidatedManifest } from '../../../../internal/createValidatedManifest';
import { createLocalInfra } from '../../../../internal/defaults';

/*** Return the complete portable Social Media Manager manifest with Projects-owned business operations. */
export default function createAppManifest(): AppManifest {
  return createValidatedManifest(manifest);
}

const SOCIAL_MANAGER_OPERATIONS = {
  'projects.social.drafts.create': { intent: 'create', method: 'POST', path: '/drafts' },
  'projects.social.drafts.list': { intent: 'read', method: 'GET', path: '/drafts' },
  'projects.social.drafts.read': { intent: 'read', method: 'GET', path: '/drafts/:draftId' },
  'projects.social.drafts.update': { intent: 'update', method: 'PATCH', path: '/drafts/:draftId' },
  'projects.social.media.upload': { intent: 'create', method: 'POST', path: '/media' },
  'projects.social.media.list': { intent: 'read', method: 'GET', path: '/media' },
  'projects.social.media.read': { intent: 'read', method: 'GET', path: '/media/:mediaId' },
  'projects.social.media.remove': { intent: 'delete', method: 'DELETE', path: '/media/:mediaId' },
  'projects.social.capabilities.read': { intent: 'read', method: 'GET', path: '/capabilities' },
  'projects.social.content.validate': {
    intent: 'create',
    method: 'POST',
    path: '/content/validate',
  },
  'projects.social.preview.prepare': { intent: 'create', method: 'POST', path: '/previews' },
  'projects.social.analytics.capabilities': {
    intent: 'read',
    method: 'GET',
    path: '/analytics/capabilities',
  },
  'projects.social.analytics.retrieve': { intent: 'create', method: 'POST', path: '/analytics' },
  'projects.social.connections.list': { intent: 'read', method: 'GET', path: '/connections' },
  'projects.social.connections.connect': { intent: 'create', method: 'POST', path: '/connections' },
  'projects.social.connections.complete': {
    intent: 'create',
    method: 'POST',
    path: '/connections/attempts/complete',
  },
  'projects.social.connections.cancel': {
    intent: 'delete',
    method: 'DELETE',
    path: '/connections/attempts/:attemptId',
  },
  'projects.social.connections.reconnect': {
    intent: 'create',
    method: 'POST',
    path: '/connections/:connectionId/reconnect',
  },
  'projects.social.connections.refresh': {
    intent: 'create',
    method: 'POST',
    path: '/connections/:connectionId/refresh',
  },
  'projects.social.connections.health': {
    intent: 'read',
    method: 'GET',
    path: '/connections/:connectionId/health',
  },
  'projects.social.connections.destinations.list': {
    intent: 'read',
    method: 'GET',
    path: '/connections/:connectionId/destinations',
  },
  'projects.social.connections.disconnect': {
    intent: 'delete',
    method: 'DELETE',
    path: '/connections/:connectionId',
  },
  'projects.social.connections.revocation.reconcile': {
    intent: 'create',
    method: 'POST',
    path: '/connections/:connectionId/revocation/reconcile',
  },
  'projects.social.publications.prepare': {
    intent: 'create',
    method: 'POST',
    path: '/publications',
  },
  'projects.social.publications.publish': {
    intent: 'create',
    method: 'POST',
    path: '/publications/publish',
  },
  'projects.social.publications.schedule': {
    intent: 'create',
    method: 'POST',
    path: '/publications/schedule',
  },
  'projects.social.publications.cancel': {
    intent: 'delete',
    method: 'DELETE',
    path: '/publications/:runId',
  },
  'projects.social.publications.execution.status': {
    intent: 'read',
    method: 'GET',
    path: '/publications/:runId',
  },
  'projects.social.publications.approval.status': {
    intent: 'read',
    method: 'GET',
    path: '/publications/:runId/approval',
  },
  'projects.social.publications.approval.resolve': {
    intent: 'update',
    method: 'POST',
    path: '/publications/:runId/approval',
  },
  'projects.social.publications.scheduled.list': {
    intent: 'read',
    method: 'GET',
    path: '/publications/scheduled',
  },
  'projects.social.publications.history.list': {
    intent: 'read',
    method: 'GET',
    path: '/publications/history',
  },
  'projects.social.publications.receipts.list': {
    intent: 'read',
    method: 'GET',
    path: '/publications/receipts',
  },
} as const;

/*** Declare the complete portable operation surface implemented only by the trusted Projects host. */
function createSocialManagerApi(): InternalRestApiDefinition {
  return {
    id: 'social-manager',
    origin: 'internal',
    protocol: 'rest',
    name: 'Social Manager',
    description: 'Authenticated durable Social Manager operations hosted by Projects.',
    basePath: '/api/social-manager',
    endpoints: {
      social: {
        id: 'social',
        kind: 'http',
        path: '/',
        operations: Object.fromEntries(
          Object.entries(SOCIAL_MANAGER_OPERATIONS).map(([id, operation]) => [
            id,
            { id, protocol: 'http', ...operation },
          ]),
        ),
      },
    },
    handlers: Object.fromEntries(
      Object.keys(SOCIAL_MANAGER_OPERATIONS).map((operationId) => [
        operationId,
        { operationId, capability: operationId as Capability['id'] },
      ]),
    ),
  };
}

/*** Convert serializable operation input into Runtime's portable binding input map. */
function literalInput(input: Record<string, BindingExpression | BindingValue>): BindingInputMap {
  return Object.fromEntries(
    Object.entries(input).map(([key, value]) => [
      key,
      isBindingExpression(value) ? value : { kind: 'literal', value },
    ]),
  );
}

/*** Identify the portable expression shapes accepted by a Runtime operation input. */
function isBindingExpression(value: BindingExpression | BindingValue): value is BindingExpression {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    ('kind' in value || 'capability' in value)
  );
}

/*** Read a controlled session value while preserving the approved first-render sample. */
function sessionValue(path: string, fallback: BindingValue): BindingExpression {
  return {
    kind: 'fallback',
    value: { capability: 'state.social-media-manager', path },
    fallback: { kind: 'literal', value: fallback },
  };
}

/*** Create one semantic heading in the shared Studio-inspired visual hierarchy. */
function heading(id: string, text: string, level: 1 | 2 | 3 = 2): UiNode {
  return { id, type: 'Heading', props: { text, level, size: `h${level}` } };
}

/*** Create explanatory copy, including explicit provider and runtime limitations. */
function copy(id: string, text: string, variant: 'body' | 'bodySmall' | 'lead' = 'body'): UiNode {
  return { id, type: 'Text', props: { text, variant } };
}

/*** Create a touch-sized action without inventing a provider-backed result. */
function action(id: string, label: string, disabled = false): UiNode {
  return {
    id,
    type: 'Button',
    props: { children: label, variant: 'solid', size: 'l', disabled },
    style: { minHeight: 44 },
  };
}

/*** Create one consistent card for the light lavender Studio shell. */
function card(id: string, children: readonly UiNode[]): UiNode {
  return {
    id,
    type: 'Card',
    props: {},
    children: [...children],
    style: { borderRadius: 20, padding: 16, gap: 8 },
  };
}

/*** Bind a released Button or Card event to an authored Navigator route. */
function navigate(
  componentId: string,
  componentType: string,
  route: string,
): ComponentDataBindingRegistry[string] {
  return {
    componentId,
    componentType,
    events: {
      press: [
        {
          target: {
            capability: 'navigator.navigate',
            input: { route: { kind: 'literal', value: route } },
          },
        },
      ],
    },
  };
}

/*** Invoke one declared Projects operation without locally representing a server-owned outcome. */
function invokeSocialOperation(
  componentId: string,
  operationId: keyof typeof SOCIAL_MANAGER_OPERATIONS,
  input: Record<string, BindingExpression | BindingValue>,
): ComponentDataBindingRegistry[string] {
  const invocation = {
    target: {
      capability: `api.social-manager.${operationId}`,
      input: literalInput(input),
      result: `social-manager.${operationId}`,
    },
  } satisfies EventBinding;
  return {
    componentId,
    componentType: 'Button',
    events: {
      press: [invocation],
    },
  };
}

/*** Record the optional AI provider selection as session metadata without accepting credentials. */
function setAiProviderMetadata(componentId: string): ComponentDataBindingRegistry[string] {
  return {
    componentId,
    componentType: 'Select',
    events: {
      valueChange: [
        {
          target: {
            capability: 'state.set',
            input: {
              path: { kind: 'literal', value: 'social-media-manager.ai-provider' },
              value: {
                kind: 'object',
                fields: {
                  provider: { capability: 'select.valueChange', path: 'payload.value' },
                  credentialStorage: { kind: 'literal', value: 'host-managed' },
                  secretPayload: { kind: 'literal', value: false },
                },
              },
            },
          },
        },
      ],
    },
  };
}

/*** Keep one user-authored input in the active Runtime session without treating it as a draft. */
function setSessionValue(
  componentId: string,
  componentType: string,
  eventName: string,
  capability: `${string}.${string}`,
  valuePath: string,
  path: string,
  fallback: BindingValue,
): ComponentDataBindingRegistry[string] {
  return {
    componentId,
    componentType,
    props: { value: { value: sessionValue(path, fallback) } },
    events: {
      [eventName]: [
        {
          target: {
            capability: 'state.set',
            input: {
              path: { kind: 'literal', value: `social-media-manager.${path}` },
              value: { capability, path: valuePath },
            },
          },
        },
      ],
    },
  };
}

const bindings: ComponentDataBindingRegistry = {
  'onboarding-continue': navigate('onboarding-continue', 'Button', '/calendar'),
  'onboarding-ai-provider': setAiProviderMetadata('onboarding-ai-provider'),
  'onboarding-provider': setSessionValue(
    'onboarding-provider',
    'Select',
    'valueChange',
    'select.valueChange',
    'payload.value',
    'connection.provider',
    'instagram-login',
  ),
  'onboarding-connect-provider': invokeSocialOperation(
    'onboarding-connect-provider',
    'projects.social.connections.connect',
    {
      provider: sessionValue('connection.provider', 'instagram-login'),
      requestedScopes: ['content.publish'],
    },
  ),
  'onboarding-connection-attempt': {
    componentId: 'onboarding-connection-attempt',
    componentType: 'Text',
    props: {
      text: {
        value: {
          kind: 'fallback',
          value: {
            capability: 'api.social-manager.projects.social.connections.connect',
            result: 'social-manager.projects.social.connections.connect',
            path: 'authorizationUrl',
          },
          fallback: {
            kind: 'literal',
            value: 'No provider authorization request has been started.',
          },
        },
      },
    },
  },
  'onboarding-connection-status': {
    componentId: 'onboarding-connection-status',
    componentType: 'Text',
    props: {
      text: {
        value: {
          kind: 'fallback',
          value: {
            capability: 'api.social-manager.projects.social.connections.list',
            result: 'social-manager.projects.social.connections.list',
            path: '0.provider',
          },
          fallback: { kind: 'literal', value: 'No connected provider accounts are available yet.' },
        },
      },
    },
  },
  'calendar-new-post': navigate('calendar-new-post', 'Button', '/composer'),
  'campaign-open-spring': navigate('campaign-open-spring', 'Card', '/composer'),
  'library-compose': navigate('library-compose', 'Button', '/composer'),
  'composer-title-input': setSessionValue(
    'composer-title-input',
    'TextInput',
    'changeText',
    'textInput.changeText',
    'payload.value',
    'draft.title',
    'Design systems, in motion',
  ),
  'composer-caption': setSessionValue(
    'composer-caption',
    'TextInput',
    'changeText',
    'textInput.changeText',
    'payload.value',
    'draft.text',
    'A calmer way to coordinate every channel.',
  ),
  'composer-connection-id': setSessionValue(
    'composer-connection-id',
    'TextInput',
    'changeText',
    'textInput.changeText',
    'payload.value',
    'draft.connectionId',
    '',
  ),
  'composer-target-id': setSessionValue(
    'composer-target-id',
    'TextInput',
    'changeText',
    'textInput.changeText',
    'payload.value',
    'draft.targetId',
    '',
  ),
  'composer-save-draft': invokeSocialOperation(
    'composer-save-draft',
    'projects.social.drafts.create',
    {
      title: sessionValue('draft.title', 'Design systems, in motion'),
      text: sessionValue('draft.text', 'A calmer way to coordinate every channel.'),
      mediaIds: [],
      destinations: {
        kind: 'array',
        items: [
          {
            kind: 'object',
            fields: {
              connectionId: sessionValue('draft.connectionId', ''),
              targetId: sessionValue('draft.targetId', ''),
              text: sessionValue('draft.text', 'A calmer way to coordinate every channel.'),
              mediaIds: { kind: 'literal', value: [] },
            },
          },
        ],
      },
    },
  ),
  'composer-preview-draft': invokeSocialOperation(
    'composer-preview-draft',
    'projects.social.preview.prepare',
    {
      draftId: {
        capability: 'api.social-manager.projects.social.drafts.create',
        result: 'social-manager.projects.social.drafts.create',
        path: 'id',
      },
      revision: {
        capability: 'api.social-manager.projects.social.drafts.create',
        result: 'social-manager.projects.social.drafts.create',
        path: 'revision',
      },
      destinationIndex: 0,
    },
  ),
  'preview-instagram-handle': {
    componentId: 'preview-instagram-handle',
    componentType: 'Heading',
    props: {
      text: {
        value: {
          kind: 'fallback',
          value: {
            capability: 'api.social-manager.projects.social.preview.prepare',
            result: 'social-manager.projects.social.preview.prepare',
            path: 'target.accountId',
          },
          fallback: { kind: 'literal', value: 'Connected destination' },
        },
      },
    },
  },
  'preview-instagram-copy': {
    componentId: 'preview-instagram-copy',
    componentType: 'Text',
    props: {
      text: {
        value: {
          kind: 'fallback',
          value: {
            capability: 'api.social-manager.projects.social.preview.prepare',
            result: 'social-manager.projects.social.preview.prepare',
            path: 'text',
          },
          fallback: {
            kind: 'literal',
            value: 'Save a draft, then prepare its exact provider preview.',
          },
        },
      },
    },
  },
  'preview-linkedin-name': {
    componentId: 'preview-linkedin-name',
    componentType: 'Heading',
    props: {
      text: {
        value: {
          kind: 'fallback',
          value: {
            capability: 'api.social-manager.projects.social.preview.prepare',
            result: 'social-manager.projects.social.preview.prepare',
            path: 'target.provider',
          },
          fallback: { kind: 'literal', value: 'Provider-validated content' },
        },
      },
    },
  },
  'preview-linkedin-copy': {
    componentId: 'preview-linkedin-copy',
    componentType: 'Text',
    props: {
      text: {
        value: {
          kind: 'fallback',
          value: {
            capability: 'api.social-manager.projects.social.preview.prepare',
            result: 'social-manager.projects.social.preview.prepare',
            path: 'text',
          },
          fallback: {
            kind: 'literal',
            value: 'The host returns redaction-safe preview content for the selected destination.',
          },
        },
      },
    },
  },
  'preview-request-approval': invokeSocialOperation(
    'preview-request-approval',
    'projects.social.publications.prepare',
    { draftId: '', revision: 0, destinationIndex: 0, runAt: '2026-12-04T10:00:00.000Z' },
  ),
  'approval-open-design': navigate('approval-open-design', 'Button', '/approvals/design-systems'),
  'approval-approve-design': invokeSocialOperation(
    'approval-approve-design',
    'projects.social.publications.approval.resolve',
    { approved: true },
  ),
  'schedule-confirm': invokeSocialOperation(
    'schedule-confirm',
    'projects.social.publications.schedule',
    { draftId: '', revision: 0, destinationIndex: 0, runAt: '2026-12-04T10:00:00.000Z' },
  ),
  'queue-open-composer': navigate('queue-open-composer', 'Button', '/composer'),
  'notifications-open-approval': navigate(
    'notifications-open-approval',
    'Button',
    '/approvals/design-systems',
  ),
  'analytics-open-audit': navigate('analytics-open-audit', 'Button', '/audit'),
};

const manifest = {
  metadata: {
    name: 'Social Media Manager',
    slug: 'social-media-manager',
    version: '1.0.0',
    category: 'social_community',
    themeId: 'studio-social',
  },
  themes: {
    'studio-social': {
      id: 'studio-social',
      name: 'Studio Social',
      light: { primaryColor: '#6D28D9', harmony: 'analogous' },
      dark: { primaryColor: '#6D28D9', harmony: 'analogous' },
      tokens: {
        spacing: { none: 0, xs: 4, s: 8, m: 16, l: 24, xl: 32, xxl: 48 },
        radii: { none: 0, s: 8, m: 14, l: 20, full: 9999 },
      },
    },
  },
  activeThemeId: 'studio-social',
  splashScreen: { backgroundColor: '#F7F4FF', dark: { backgroundColor: '#241334' } },
  infra: {
    ...createLocalInfra({
      signInRoute: '/onboarding',
      signUpRoute: '/onboarding',
      postSignInRoute: '/calendar',
    }),
    apis: { 'social-manager': createSocialManagerApi() },
  },
  state: { provider: 'legend', persistence: false },
  settings: { localization: { defaultLocale: 'en', locales: ['en'] } },
  navigator: {
    type: 'stack',
    implementation: 'native',
    options: { headerShown: false },
    initialRouteName: 'onboarding',
    routes: [
      { name: 'onboarding', path: '/onboarding', screenId: 'onboarding' },
      {
        name: '(workspace)',
        navigator: {
          type: 'tabs',
          implementation: 'headless',
          presentation: 'bottom',
          initialRouteName: 'calendar',
          routes: [
            { name: 'calendar', path: '/calendar', label: 'Calendar', screenId: 'calendar' },
            { name: 'campaigns', path: '/campaigns', label: 'Campaigns', screenId: 'campaigns' },
            { name: 'library', path: '/library', label: 'Library', screenId: 'library' },
            { name: 'approvals', path: '/approvals', label: 'Approvals', screenId: 'approvals' },
            { name: 'insights', path: '/insights', label: 'Insights', screenId: 'analytics' },
          ],
        },
      },
      { name: 'composer', path: '/composer', screenId: 'composer' },
      { name: 'preview', path: '/preview', screenId: 'preview' },
      { name: 'approval-detail', path: '/approvals/design-systems', screenId: 'approval-detail' },
      { name: 'schedule', path: '/schedule', screenId: 'schedule' },
      { name: 'queue', path: '/queue', screenId: 'queue' },
      { name: 'notifications', path: '/notifications', screenId: 'notifications' },
      { name: 'audit', path: '/audit', screenId: 'audit' },
      { name: 'automation', path: '/automation', screenId: 'automation' },
    ],
  },
  screens: {
    onboarding: {
      id: 'onboarding',
      name: 'Workspace onboarding',
      title: 'Set up your workspace',
      description: 'Local workspace setup without provider credentials in the manifest.',
      dataLoaders: [
        {
          capability: 'api.social-manager.projects.social.connections.list',
          result: 'social-manager.projects.social.connections.list',
        },
      ],
      root: {
        id: 'onboarding-root',
        type: 'Screen',
        props: { scroll: true, width: 'narrow' },
        children: [
          heading('onboarding-title', 'Make every post feel on-brand', 1),
          copy(
            'onboarding-copy',
            'Start with a workspace, then connect publishing providers in your host application. No credentials are stored in this template.',
            'lead',
          ),
          {
            id: 'workspace-name',
            type: 'TextInput',
            props: { label: 'Workspace name', placeholder: 'Northstar Studio', value: '' },
          },
          {
            id: 'workspace-timezone',
            type: 'Select',
            props: {
              label: 'Timezone',
              value: 'Europe/Zurich',
              options: [
                { value: 'Europe/Zurich', label: 'Europe/Zurich' },
                { value: 'America/New_York', label: 'America/New York' },
              ],
            },
          },
          {
            id: 'onboarding-ai-provider',
            type: 'Select',
            props: {
              label: 'Optional AI provider',
              defaultValue: 'manual',
              helperText:
                'Save provider metadata for this session only. Connect credentials in your host application; never paste a key here.',
              options: [
                { value: 'manual', label: 'Manual workflow only' },
                { value: 'host-managed-ai', label: 'Host-managed AI provider' },
              ],
            },
          },
          card('onboarding-accounts', [
            heading('onboarding-accounts-title', 'Channels', 2),
            copy(
              'onboarding-accounts-copy',
              'Start a provider-owned authorization request here. Credentials remain with the provider and are never entered in this app.',
            ),
            {
              id: 'onboarding-provider',
              type: 'Select',
              props: {
                label: 'Provider',
                value: 'instagram-login',
                options: [
                  { value: 'instagram-login', label: 'Instagram' },
                  { value: 'linkedin', label: 'LinkedIn' },
                ],
              },
            },
            action('onboarding-connect-provider', 'Connect provider'),
            copy(
              'onboarding-connection-attempt',
              'No provider authorization request has been started.',
              'bodySmall',
            ),
            copy(
              'onboarding-connection-status',
              'No connected provider accounts are available yet.',
              'bodySmall',
            ),
          ]),
          action('onboarding-continue', 'Open content calendar'),
        ],
      },
    },
    calendar: {
      id: 'calendar',
      name: 'Content calendar',
      title: 'Content calendar',
      description: 'Local calendar overview with day, week, and month planning states.',
      root: {
        id: 'calendar-root',
        type: 'Screen',
        props: { scroll: true, width: 'default' },
        children: [
          heading('calendar-title', 'Content calendar', 1),
          copy(
            'calendar-mobile-hint',
            'On touch devices, swipe between calendar ranges and use the bottom navigation to keep planning in reach.',
            'bodySmall',
          ),
          {
            id: 'calendar-range',
            type: 'Tabs',
            props: { defaultValue: 'week', accessibilityLabel: 'Calendar range' },
            children: [
              {
                id: 'calendar-range-list',
                type: 'TabList',
                props: { fill: true },
                children: [
                  { id: 'calendar-day-tab', type: 'Tab', props: { value: 'day', label: 'Day' } },
                  { id: 'calendar-week-tab', type: 'Tab', props: { value: 'week', label: 'Week' } },
                  {
                    id: 'calendar-month-tab',
                    type: 'Tab',
                    props: { value: 'month', label: 'Month' },
                  },
                ],
              },
              {
                id: 'calendar-day-panel',
                type: 'TabPanel',
                props: { value: 'day' },
                children: [
                  card('calendar-day-card', [
                    copy(
                      'calendar-day-copy',
                      'Tuesday 10:00 — Instagram carousel: Design systems, in motion.',
                    ),
                  ]),
                ],
              },
              {
                id: 'calendar-week-panel',
                type: 'TabPanel',
                props: { value: 'week' },
                children: [
                  card('calendar-week-card', [
                    copy(
                      'calendar-week-copy',
                      'Tue: approval review · Thu: LinkedIn post · Fri: campaign retrospective.',
                    ),
                  ]),
                ],
              },
              {
                id: 'calendar-month-panel',
                type: 'TabPanel',
                props: { value: 'month' },
                children: [
                  card('calendar-month-card', [
                    copy(
                      'calendar-month-copy',
                      'April contains 12 planned items. Published delivery status is available only from the trusted host.',
                    ),
                  ]),
                ],
              },
            ],
          },
          action('calendar-new-post', 'Create post'),
        ],
      },
    },
    campaigns: {
      id: 'campaigns',
      name: 'Campaigns',
      title: 'Campaign overview',
      description: 'Sample campaign board with no claimed delivery results.',
      root: {
        id: 'campaigns-root',
        type: 'Screen',
        props: { scroll: true, width: 'default' },
        children: [
          heading('campaigns-title', 'Campaign overview', 1),
          card('campaign-open-spring', [
            heading('campaign-spring-title', 'Spring product story', 2),
            copy(
              'campaign-spring-copy',
              '3 drafts · 1 awaiting approval · channel delivery requires a configured provider.',
            ),
          ]),
          card('campaign-community', [
            heading('campaign-community-title', 'Community pulse', 2),
            copy(
              'campaign-community-copy',
              'Brief ready. Performance data is unavailable until an analytics adapter is connected.',
            ),
          ]),
        ],
      },
    },
    library: {
      id: 'library',
      name: 'Media library',
      title: 'Media library',
      description: 'A local asset inventory with honest upload and provider limits.',
      root: {
        id: 'library-root',
        type: 'Screen',
        props: { scroll: true, width: 'default' },
        children: [
          heading('library-title', 'Media library', 1),
          card('library-empty', [
            heading('library-empty-title', 'No media connected', 2),
            copy(
              'library-empty-copy',
              'Your host can supply a media provider. This portable template does not pretend that uploads or remote assets exist.',
            ),
          ]),
          action('library-compose', 'Compose with local preview'),
        ],
      },
    },
    composer: {
      id: 'composer',
      name: 'Composer',
      title: 'Compose post',
      description: 'Draft content locally before any provider-backed publishing step.',
      root: {
        id: 'composer-root',
        type: 'Screen',
        props: { scroll: true, width: 'default' },
        children: [
          heading('composer-title', 'Compose post', 1),
          {
            id: 'composer-title-input',
            type: 'TextInput',
            props: { label: 'Internal title', value: 'Design systems, in motion' },
          },
          {
            id: 'composer-caption',
            type: 'TextInput',
            props: {
              label: 'Caption',
              value: 'A calmer way to coordinate every channel.',
              multiline: true,
              placeholder: 'Write your post',
            },
          },
          {
            id: 'composer-channels',
            type: 'Checkbox',
            props: { label: 'Instagram and LinkedIn selected', checked: true },
          },
          {
            id: 'composer-connection-id',
            type: 'TextInput',
            props: {
              label: 'Connected account ID',
              placeholder: 'Select a provider-owned connection',
              value: '',
            },
          },
          {
            id: 'composer-target-id',
            type: 'TextInput',
            props: {
              label: 'Destination ID',
              placeholder: 'Select an authorized destination',
              value: '',
            },
          },
          card('composer-provider-state', [
            copy(
              'composer-provider-copy',
              'Save an exact host-owned draft with a connected account and destination. The host validates provider capabilities before it prepares a preview.',
            ),
          ]),
          action('composer-save-draft', 'Save draft'),
          action('composer-preview-draft', 'Preview draft'),
        ],
      },
    },
    preview: {
      id: 'preview',
      name: 'Channel preview',
      title: 'Review channel previews',
      description: 'Channel-specific local content preview.',
      root: {
        id: 'preview-root',
        type: 'Screen',
        props: { scroll: true, width: 'default' },
        children: [
          heading('preview-title', 'Review channel previews', 1),
          {
            id: 'preview-channels',
            type: 'Tabs',
            props: { defaultValue: 'instagram', accessibilityLabel: 'Channel previews' },
            children: [
              {
                id: 'preview-channel-list',
                type: 'TabList',
                props: { fill: true },
                children: [
                  {
                    id: 'preview-instagram-tab',
                    type: 'Tab',
                    props: { value: 'instagram', label: 'Instagram' },
                  },
                  {
                    id: 'preview-linkedin-tab',
                    type: 'Tab',
                    props: { value: 'linkedin', label: 'LinkedIn' },
                  },
                ],
              },
              {
                id: 'preview-instagram-panel',
                type: 'TabPanel',
                props: { value: 'instagram' },
                children: [
                  card('preview-instagram-card', [
                    heading('preview-instagram-handle', 'Connected destination', 3),
                    copy(
                      'preview-instagram-copy',
                      'Save a draft, then prepare its exact provider preview.',
                    ),
                  ]),
                ],
              },
              {
                id: 'preview-linkedin-panel',
                type: 'TabPanel',
                props: { value: 'linkedin' },
                children: [
                  card('preview-linkedin-card', [
                    heading('preview-linkedin-name', 'Provider-validated content', 3),
                    copy(
                      'preview-linkedin-copy',
                      'The host returns redaction-safe preview content for the selected destination.',
                    ),
                  ]),
                ],
              },
            ],
          },
          action('preview-request-approval', 'Send for approval'),
        ],
      },
    },
    approvals: {
      id: 'approvals',
      name: 'Approval inbox',
      title: 'Approval inbox',
      description: 'Collaborative review queue backed by exact host-owned publication approvals.',
      root: {
        id: 'approvals-root',
        type: 'Screen',
        props: { scroll: true, width: 'default' },
        children: [
          heading('approvals-title', 'Approval inbox', 1),
          copy(
            'approvals-mobile-hint',
            'Touch review keeps the decision close: open an item, inspect both channel previews, then approve or request changes.',
            'bodySmall',
          ),
          card('approval-design-card', [
            heading('approval-design-title', 'Design systems, in motion', 2),
            copy(
              'approval-design-copy',
              'Requested by Maya · Instagram + LinkedIn · waiting for your decision.',
            ),
            action('approval-open-design', 'Review post'),
          ]),
        ],
      },
    },
    'approval-detail': {
      id: 'approval-detail',
      name: 'Approval detail',
      title: 'Review post',
      description: 'Collaborative approval detail with explicit external-delivery boundary.',
      root: {
        id: 'approval-detail-root',
        type: 'Screen',
        props: { scroll: true, width: 'narrow' },
        children: [
          heading('approval-detail-title', 'Design systems, in motion', 1),
          copy(
            'approval-detail-copy',
            'The author requested approval for Instagram and LinkedIn. Approval is recorded only for this runtime session.',
          ),
          {
            id: 'approval-comment',
            type: 'TextInput',
            props: {
              label: 'Comment',
              placeholder: 'Optional feedback',
              value: '',
              multiline: true,
            },
          },
          action('approval-approve-design', 'Approve and schedule'),
        ],
      },
    },
    schedule: {
      id: 'schedule',
      name: 'Schedule post',
      title: 'Schedule post',
      description:
        'Schedule selection is submitted to the trusted host; no client-side publication is asserted.',
      root: {
        id: 'schedule-root',
        type: 'Screen',
        props: { scroll: true, width: 'narrow' },
        children: [
          heading('schedule-title', 'Schedule post', 1),
          {
            id: 'schedule-date',
            type: 'DatePicker',
            props: { label: 'Publish date', value: '2026-11-18' },
          },
          {
            id: 'schedule-time',
            type: 'TimePicker',
            props: { label: 'Publish time', value: '10:00' },
          },
          copy(
            'schedule-boundary',
            'Scheduling requests an exact host-owned approval and Flow run. Only its durable receipt can confirm delivery.',
          ),
          action('schedule-confirm', 'Add to scheduled queue'),
        ],
      },
    },
    queue: {
      id: 'queue',
      name: 'Scheduled queue',
      title: 'Scheduled queue',
      description: 'Session-local scheduled queue, not proof of remote publishing.',
      root: {
        id: 'queue-root',
        type: 'Screen',
        props: { scroll: true, width: 'default' },
        children: [
          heading('queue-title', 'Scheduled queue', 1),
          card('queue-design-card', [
            heading('queue-design-title', 'Tue 18 Nov · 10:00', 2),
            copy(
              'queue-design-copy',
              'Design systems, in motion · Instagram + LinkedIn · awaiting server-authoritative queue status.',
            ),
          ]),
          action('queue-open-composer', 'Create another post'),
        ],
      },
    },
    notifications: {
      id: 'notifications',
      name: 'Notifications',
      title: 'Notifications',
      description: 'Local notification feed without invented remote events.',
      root: {
        id: 'notifications-root',
        type: 'Screen',
        props: { scroll: true, width: 'default' },
        children: [
          heading('notifications-title', 'Notifications', 1),
          card('notifications-approval-card', [
            copy(
              'notifications-approval-copy',
              'Maya requested your approval for “Design systems, in motion”.',
            ),
            action('notifications-open-approval', 'Open review'),
          ]),
        ],
      },
    },
    analytics: {
      id: 'analytics',
      name: 'Analytics',
      title: 'Analytics',
      description:
        'Analytics dashboard that distinguishes unavailable data from measured outcomes.',
      root: {
        id: 'analytics-root',
        type: 'Screen',
        props: { scroll: true, width: 'default' },
        children: [
          heading('analytics-title', 'Analytics', 1),
          {
            id: 'analytics-status',
            type: 'MetricCard',
            props: {
              label: 'Connected analytics',
              value: 'Unavailable',
              description: 'Connect a channel analytics adapter to read measured results.',
            },
          },
          {
            id: 'analytics-reach',
            type: 'MetricCard',
            props: {
              label: 'Reach',
              value: '—',
              description: 'Provider-native metrics appear only after host retrieval.',
            },
          },
          action('analytics-open-audit', 'Open audit status'),
        ],
      },
    },
    audit: {
      id: 'audit',
      name: 'Audit status',
      title: 'Audit status',
      description: 'Honest portability and integration readiness record.',
      root: {
        id: 'audit-root',
        type: 'Screen',
        props: { scroll: true, width: 'default' },
        children: [
          heading('audit-title', 'Audit status', 1),
          card('audit-local-flow', [
            heading('audit-local-title', 'Trusted host workflow', 2),
            copy(
              'audit-local-copy',
              'Drafts, exact approvals, scheduling, receipts, and history are declared as Projects host operations.',
            ),
          ]),
          card('audit-provider-gap', [
            heading('audit-provider-title', 'External providers', 2),
            copy(
              'audit-provider-copy',
              'Deterministic local provider fixtures are host-owned. Real-provider acceptance remains outstanding, and no successful publication or metrics are shown locally.',
            ),
          ]),
          card('audit-flow-gap', [
            heading('audit-flow-title', 'Advanced automation', 2),
            copy(
              'audit-flow-copy',
              'The FlowCanvas view awaits the published @ankhorage/zora/flow owner API; no node graph is embedded in this template.',
            ),
          ]),
        ],
      },
    },
    automation: {
      id: 'automation',
      name: 'Automation',
      title: 'Advanced automation',
      description: 'Explicit future Flow integration boundary.',
      root: {
        id: 'automation-root',
        type: 'Screen',
        props: { scroll: true, width: 'default' },
        children: [
          heading('automation-title', 'Advanced automation', 1),
          copy(
            'automation-copy',
            'Automation authoring is unavailable until @ankhorage/zora/flow publishes its public FlowCanvas API. Everyday drafting, review, and scheduling do not require a graph.',
          ),
          action('automation-unavailable', 'FlowCanvas unavailable', true),
        ],
      },
    },
  },
  dataBindings: bindings,
} satisfies AppManifest;
