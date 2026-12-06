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
  'projects.social.drafts.create': {
    intent: 'create',
    method: 'POST',
    path: '/drafts',
    request: draftRequest(),
    response: { status: 201, contentType: 'application/json', schema: draftSchema() },
  },
  'projects.social.drafts.list': {
    intent: 'read',
    method: 'GET',
    path: '/drafts',
    response: { status: 200, contentType: 'application/json', schema: draftListSchema() },
  },
  'projects.social.drafts.read': {
    intent: 'read',
    method: 'GET',
    path: '/drafts/:draftId',
    request: pathRequest('draftId'),
    response: { status: 200, contentType: 'application/json', schema: draftSchema() },
  },
  'projects.social.drafts.update': {
    intent: 'update',
    method: 'PATCH',
    path: '/drafts/:draftId',
    request: {
      ...draftRequest(),
      parameters: [pathParameter('draftId')],
    },
    response: { status: 200, contentType: 'application/json', schema: draftSchema() },
  },
  'projects.social.media.upload': {
    intent: 'create',
    method: 'POST',
    path: '/media',
    request: {
      contentType: 'application/json',
      schema: {
        type: 'object',
        required: ['contentType', 'base64'],
        properties: { contentType: { type: 'string' }, base64: { type: 'string' } },
      },
    },
    response: { status: 201, contentType: 'application/json', schema: mediaSchema() },
  },
  'projects.social.media.list': {
    intent: 'read',
    method: 'GET',
    path: '/media',
    response: { status: 200, contentType: 'application/json', schema: mediaListSchema() },
  },
  'projects.social.media.read': {
    intent: 'read',
    method: 'GET',
    path: '/media/:mediaId',
    request: pathRequest('mediaId'),
    response: { status: 200, contentType: 'application/json', schema: mediaSchema() },
  },
  'projects.social.media.content': {
    intent: 'read',
    method: 'GET',
    path: '/media/:mediaId/content',
    request: pathRequest('mediaId'),
  },
  'projects.social.media.remove': {
    intent: 'delete',
    method: 'DELETE',
    path: '/media/:mediaId',
    request: pathRequest('mediaId'),
    response: { status: 204 },
  },
  'projects.social.capabilities.read': {
    intent: 'read',
    method: 'GET',
    path: '/capabilities',
    request: { parameters: selectionParameters('query') },
  },
  'projects.social.content.validate': {
    intent: 'create',
    method: 'POST',
    path: '/content/validate',
  },
  'projects.social.preview.prepare': {
    intent: 'create',
    method: 'POST',
    path: '/previews',
    request: publicationRequest(false),
    response: { status: 200, contentType: 'application/json', schema: { type: 'object' } },
  },
  'projects.social.analytics.capabilities': {
    intent: 'read',
    method: 'GET',
    path: '/analytics/capabilities',
  },
  'projects.social.analytics.retrieve': { intent: 'create', method: 'POST', path: '/analytics' },
  'projects.social.connections.list': {
    intent: 'read',
    method: 'GET',
    path: '/connections',
    response: { status: 200, contentType: 'application/json', schema: connectionListSchema() },
  },
  'projects.social.connections.connect': {
    intent: 'create',
    method: 'POST',
    path: '/connections',
    request: {
      contentType: 'application/json',
      schema: {
        type: 'object',
        required: ['provider', 'requestedScopes'],
        properties: {
          provider: {
            type: 'string',
            enum: ['facebook-login', 'instagram-login', 'linkedin', 'pinterest'],
          },
          requestedScopes: { type: 'array', items: { type: 'string' } },
        },
      },
    },
    response: {
      status: 201,
      contentType: 'application/json',
      schema: authorizationAttemptSchema(),
    },
  },
  'projects.social.connections.complete': {
    intent: 'create',
    method: 'POST',
    path: '/connections/attempts/complete',
    request: {
      contentType: 'application/json',
      schema: {
        type: 'object',
        required: ['attemptId', 'payload'],
        properties: { attemptId: { type: 'string' }, payload: { type: 'string' } },
      },
    },
    response: { status: 200, contentType: 'application/json', schema: connectionSchema() },
  },
  'projects.social.connections.cancel': {
    intent: 'delete',
    method: 'DELETE',
    path: '/connections/attempts/:attemptId',
    request: pathRequest('attemptId'),
  },
  'projects.social.connections.reconnect': {
    intent: 'create',
    method: 'POST',
    path: '/connections/:connectionId/reconnect',
    request: pathRequest('connectionId'),
  },
  'projects.social.connections.refresh': {
    intent: 'create',
    method: 'POST',
    path: '/connections/:connectionId/refresh',
    request: pathRequest('connectionId'),
  },
  'projects.social.connections.health': {
    intent: 'read',
    method: 'GET',
    path: '/connections/:connectionId/health',
    request: pathRequest('connectionId'),
  },
  'projects.social.connections.destinations.list': {
    intent: 'read',
    method: 'GET',
    path: '/connections/:connectionId/destinations',
    request: {
      parameters: [
        pathParameter('connectionId'),
        {
          name: 'operation',
          location: 'query',
          required: true,
          schema: { type: 'string' },
        },
      ],
    },
    response: { status: 200, contentType: 'application/json', schema: destinationListSchema() },
  },
  'projects.social.connections.disconnect': {
    intent: 'delete',
    method: 'DELETE',
    path: '/connections/:connectionId',
    request: connectionTargetRequest(),
  },
  'projects.social.connections.revocation.reconcile': {
    intent: 'create',
    method: 'POST',
    path: '/connections/:connectionId/revocation/reconcile',
    request: connectionTargetRequest(),
  },
  'projects.social.publications.prepare': {
    intent: 'create',
    method: 'POST',
    path: '/publications',
    request: publicationRequest(true),
  },
  'projects.social.publications.publish': {
    intent: 'create',
    method: 'POST',
    path: '/publications/publish',
    request: publicationRequest(false),
  },
  'projects.social.publications.schedule': {
    intent: 'create',
    method: 'POST',
    path: '/publications/schedule',
    request: publicationRequest(true),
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
    request: {
      contentType: 'application/json',
      parameters: [pathParameter('runId')],
      schema: {
        type: 'object',
        required: ['approved'],
        properties: { approved: { type: 'boolean' } },
      },
    },
  },
  'projects.social.publications.scheduled.list': {
    intent: 'read',
    method: 'GET',
    path: '/publications/scheduled',
  },
  'projects.social.publications.calendar.list': {
    intent: 'read',
    method: 'GET',
    path: '/publications/calendar',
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

/*** Describe the opaque connection identifier required by a released host route. */
function pathParameter(name: string) {
  return { name, location: 'path' as const, required: true, schema: { type: 'string' as const } };
}

/*** Declare the immutable media metadata returned by the trusted Social Manager host. */
function mediaSchema() {
  return {
    type: 'object' as const,
    required: ['mediaId', 'kind', 'contentType', 'byteLength', 'createdAt'],
    properties: {
      mediaId: { type: 'string' as const },
      kind: { type: 'string' as const, enum: ['image', 'video'] },
      contentType: { type: 'string' as const },
      byteLength: { type: 'integer' as const },
      createdAt: { type: 'string' as const, format: 'date-time' },
    },
  };
}

/*** Declare the host list response for immutable selectable media. */
function mediaListSchema() {
  return { type: 'array' as const, items: mediaSchema() };
}

/*** Project the trusted host's scheduled publication queue into the reactive workspace table. */
function scheduledPublicationRows(): BindingExpression {
  return {
    kind: 'fallback',
    value: {
      capability: 'api.social-manager.projects.social.publications.scheduled.list',
      result: 'social-manager.projects.social.publications.scheduled.list',
    },
    fallback: { kind: 'literal', value: [] },
  };
}

/*** Bind Calendar directly to Projects' released publication projection while preserving an empty first render. */
function calendarPublicationEvents(): BindingExpression {
  return {
    kind: 'fallback',
    value: {
      capability: 'api.social-manager.projects.social.publications.calendar.list',
      result: 'social-manager.projects.social.publications.calendar.list',
    },
    fallback: { kind: 'literal', value: [] },
  };
}

/*** Declare one caller-owned connection projection without authorization material. */
function connectionSchema() {
  return {
    type: 'object' as const,
    required: ['connectionId', 'provider', 'accountId', 'status', 'scopes', 'revision'],
    properties: {
      connectionId: { type: 'string' as const },
      provider: { type: 'string' as const },
      accountId: { type: 'string' as const },
      status: { type: 'string' as const },
      scopes: { type: 'array' as const, items: { type: 'string' as const } },
      revision: { type: 'integer' as const },
    },
  };
}

/*** Declare the host list response for authorized account selection. */
function connectionListSchema() {
  return { type: 'array' as const, items: connectionSchema() };
}

/*** Declare one discovered target that remains scoped below its selected connection. */
function destinationListSchema() {
  return {
    type: 'array' as const,
    items: {
      type: 'object' as const,
      required: ['connectionId', 'provider', 'accountId', 'targetId'],
      properties: {
        connectionId: { type: 'string' as const },
        provider: { type: 'string' as const },
        accountId: { type: 'string' as const },
        targetId: { type: 'string' as const },
        roles: { type: 'array' as const, items: { type: 'string' as const } },
        scopes: { type: 'array' as const, items: { type: 'string' as const } },
      },
    },
  };
}

/*** Declare the temporary authorization attempt returned before fixture completion. */
function authorizationAttemptSchema() {
  return {
    type: 'object' as const,
    required: ['attemptId', 'authorizationUrl', 'expiresAt'],
    properties: {
      attemptId: { type: 'string' as const },
      authorizationUrl: { type: 'string' as const },
      expiresAt: { type: 'string' as const, format: 'date-time' },
    },
  };
}

/*** Declare one immutable destination payload accepted by draft create and update. */
function destinationSchema() {
  return {
    type: 'object' as const,
    required: ['connectionId', 'targetId', 'text', 'mediaIds'],
    properties: {
      connectionId: { type: 'string' as const },
      targetId: { type: 'string' as const },
      text: { type: 'string' as const },
      mediaIds: { type: 'array' as const, items: { type: 'string' as const } },
      link: { type: 'string' as const },
    },
  };
}

/*** Declare exact draft content accepted by the server-owned draft store. */
function draftRequest() {
  return {
    contentType: 'application/json',
    schema: {
      type: 'object' as const,
      required: ['title', 'text', 'mediaIds', 'destinations'],
      properties: {
        title: { type: 'string' as const },
        text: { type: 'string' as const },
        mediaIds: { type: 'array' as const, items: { type: 'string' as const } },
        link: { type: 'string' as const },
        destinations: { type: 'array' as const, items: destinationSchema() },
      },
    },
  };
}

/*** Declare the immutable draft revision returned by the trusted host. */
function draftSchema() {
  return {
    type: 'object' as const,
    required: ['id', 'revision', 'createdAt', 'updatedAt', 'content'],
    properties: {
      id: { type: 'string' as const },
      revision: { type: 'integer' as const },
      createdAt: { type: 'string' as const, format: 'date-time' },
      updatedAt: { type: 'string' as const, format: 'date-time' },
      content: draftRequest().schema,
    },
  };
}

/*** Declare the caller-scoped draft listing response. */
function draftListSchema() {
  return { type: 'array' as const, items: draftSchema() };
}

/*** Declare an operation request containing precisely one required opaque path identifier. */
function pathRequest(name: string) {
  return { parameters: [pathParameter(name)] };
}

/*** Declare the immutable draft revision and destination index accepted by host capability reads. */
function selectionParameters(location: 'body' | 'query') {
  return [
    { name: 'draftId', location, required: true, schema: { type: 'string' as const } },
    { name: 'revision', location, required: true, schema: { type: 'integer' as const } },
    { name: 'destinationIndex', location, required: true, schema: { type: 'integer' as const } },
  ];
}

/*** Declare the host-owned publication request without a browser-supplied actor or target identity. */
function publicationRequest(scheduled: boolean) {
  return {
    contentType: 'application/json',
    schema: {
      type: 'object' as const,
      required: scheduled
        ? ['draftId', 'revision', 'destinationIndex', 'runAt']
        : ['draftId', 'revision', 'destinationIndex'],
      properties: {
        draftId: { type: 'string' as const },
        revision: { type: 'integer' as const },
        destinationIndex: { type: 'integer' as const },
        runAt: { type: 'string' as const, format: 'date-time' },
      },
    },
  };
}

/*** Declare the connection target selected only from one caller-owned connection. */
function connectionTargetRequest() {
  return {
    contentType: 'application/json',
    parameters: [pathParameter('connectionId')],
    schema: {
      type: 'object' as const,
      required: ['targetId'],
      properties: { targetId: { type: 'string' as const } },
    },
  };
}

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

/*** Select one opaque identifier from the currently repeated trusted host response item. */
function selectRepeatedHostValue(
  componentId: string,
  componentType: string,
  path: string,
  valuePath: string,
): ComponentDataBindingRegistry[string] {
  return {
    componentId,
    componentType,
    events: {
      press: [
        {
          target: {
            capability: 'state.set',
            input: {
              path: { kind: 'literal', value: `social-media-manager.${path}` },
              value: { capability: 'runtime.repeat.item', path: valuePath },
            },
          },
        },
      ],
    },
  };
}

/*** Read the latest exact draft identifier from the host create result. */
function savedDraftValue(path: string): BindingExpression {
  return {
    capability: 'api.social-manager.projects.social.drafts.create',
    result: 'social-manager.projects.social.drafts.create',
    path,
  };
}

/*** Derive the deterministic local fixture callback only from the selected released provider. */
function localFixtureCallback(): BindingExpression {
  return {
    kind: 'lookup',
    source: sessionValue('connection.provider', 'instagram-login'),
    cases: [
      {
        key: 'facebook-login',
        value: { kind: 'literal', value: 'local-fixture:facebook-login:authorized' },
      },
      {
        key: 'instagram-login',
        value: { kind: 'literal', value: 'local-fixture:instagram-login:authorized' },
      },
      { key: 'linkedin', value: { kind: 'literal', value: 'local-fixture:linkedin:authorized' } },
      { key: 'pinterest', value: { kind: 'literal', value: 'local-fixture:pinterest:authorized' } },
    ],
    fallback: { kind: 'literal', value: '' },
  };
}

/*** Select the released delegated-authorization scopes for the provider chosen during onboarding. */
function localFixtureRequestedScopes(): BindingExpression {
  return {
    kind: 'lookup',
    source: sessionValue('connection.provider', 'instagram-login'),
    cases: [
      {
        key: 'facebook-login',
        value: {
          kind: 'literal',
          value: ['pages_show_list', 'pages_read_engagement', 'pages_manage_posts'],
        },
      },
      {
        key: 'instagram-login',
        value: {
          kind: 'literal',
          value: ['instagram_business_basic', 'instagram_business_content_publishing'],
        },
      },
      { key: 'linkedin', value: { kind: 'literal', value: ['w_member_social'] } },
      {
        key: 'pinterest',
        value: { kind: 'literal', value: ['boards:read', 'pins:write', 'pins:read'] },
      },
    ],
    fallback: {
      kind: 'literal',
      value: ['instagram_business_basic', 'instagram_business_content_publishing'],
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
      requestedScopes: localFixtureRequestedScopes(),
    },
  ),
  'onboarding-complete-provider': invokeSocialOperation(
    'onboarding-complete-provider',
    'projects.social.connections.complete',
    {
      attemptId: {
        capability: 'api.social-manager.projects.social.connections.connect',
        result: 'social-manager.projects.social.connections.connect',
        path: 'attemptId',
      },
      payload: localFixtureCallback(),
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
  'calendar-dashboard-compose': navigate('calendar-dashboard-compose', 'Button', '/composer'),
  'calendar-connected-channel-provider': {
    componentId: 'calendar-connected-channel-provider',
    componentType: 'Text',
    props: { text: { value: { capability: 'runtime.repeat.item', path: 'provider' } } },
  },
  'calendar-connected-channel-account': {
    componentId: 'calendar-connected-channel-account',
    componentType: 'Text',
    props: { text: { value: { capability: 'runtime.repeat.item', path: 'accountId' } } },
  },
  'calendar-media-id': {
    componentId: 'calendar-media-id',
    componentType: 'Text',
    props: { text: { value: { capability: 'runtime.repeat.item', path: 'mediaId' } } },
  },
  'calendar-media-kind': {
    componentId: 'calendar-media-kind',
    componentType: 'Text',
    props: { text: { value: { capability: 'runtime.repeat.item', path: 'kind' } } },
  },
  'calendar-media-uploader': {
    componentId: 'calendar-media-uploader',
    componentType: 'Uploader',
    events: {
      uploadRequest: [
        {
          target: {
            capability: 'api.social-manager.projects.social.media.upload',
            input: {
              body: { capability: 'uploader.uploadRequest', path: 'payload.asset' },
            },
            result: 'social-manager.projects.social.media.upload',
          },
        },
      ],
    },
  },
  'calendar-media-choice': {
    componentId: 'calendar-media-choice',
    componentType: 'Card',
    events: {
      press: [
        {
          target: {
            capability: 'api.social-manager.projects.social.media.content',
            input: { mediaId: { capability: 'runtime.repeat.item', path: 'mediaId' } },
            result: 'social-manager.projects.social.media.content',
          },
        },
      ],
    },
  },
  'calendar-media-preview': {
    componentId: 'calendar-media-preview',
    componentType: 'Image',
    props: {
      source: {
        value: {
          capability: 'api.social-manager.projects.social.media.content',
          result: 'social-manager.projects.social.media.content',
          path: 'url',
        },
      },
    },
  },
  'calendar-library-media-id': {
    componentId: 'calendar-library-media-id',
    componentType: 'Text',
    props: { text: { value: { capability: 'runtime.repeat.item', path: 'mediaId' } } },
  },
  'calendar-schedule': {
    componentId: 'calendar-schedule',
    componentType: 'Calendar',
    props: { events: { value: calendarPublicationEvents() } },
    events: {
      dateChange: [
        {
          target: {
            capability: 'state.set',
            input: {
              path: { kind: 'literal', value: 'social-media-manager.calendar.date' },
              value: { capability: 'calendar.dateChange', path: 'payload.date' },
            },
          },
        },
      ],
      viewChange: [
        {
          target: {
            capability: 'state.set',
            input: {
              path: { kind: 'literal', value: 'social-media-manager.calendar.view' },
              value: { capability: 'calendar.viewChange', path: 'payload.view' },
            },
          },
        },
      ],
      eventActivate: [
        {
          target: {
            capability: 'navigator.navigate',
            input: { route: { kind: 'literal', value: '/queue' } },
          },
        },
      ],
    },
  },
  'calendar-publication-table': {
    componentId: 'calendar-publication-table',
    componentType: 'DataTable',
    props: {
      rows: {
        value: scheduledPublicationRows(),
        loading: { state: 'loading', value: { kind: 'literal', value: [] } },
        empty: { state: 'empty', value: { kind: 'literal', value: [] } },
        error: { state: 'error', value: { kind: 'literal', value: [] } },
      },
    },
    events: {
      rowActivate: [
        {
          target: {
            capability: 'state.set',
            input: {
              path: { kind: 'literal', value: 'social-media-manager.publication.id' },
              value: { capability: 'dataTable.rowActivate', path: 'payload.rowId' },
            },
          },
        },
        {
          target: {
            capability: 'navigator.navigate',
            input: { route: { kind: 'literal', value: '/queue' } },
          },
        },
      ],
    },
  },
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
  'schedule-run-at': setSessionValue(
    'schedule-run-at',
    'TextInput',
    'changeText',
    'textInput.changeText',
    'payload.value',
    'schedule.runAt',
    '2026-12-18T09:00:00.000Z',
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
  'composer-connection-choice': {
    componentId: 'composer-connection-choice',
    componentType: 'Card',
    events: {
      press: [
        {
          target: {
            capability: 'state.set',
            input: {
              path: { kind: 'literal', value: 'social-media-manager.draft.connectionId' },
              value: { capability: 'runtime.repeat.item', path: 'connectionId' },
            },
          },
        },
        {
          target: {
            capability: 'api.social-manager.projects.social.connections.destinations.list',
            input: literalInput({
              connectionId: { capability: 'runtime.repeat.item', path: 'connectionId' },
              operation: 'publish',
            }),
            result: 'social-manager.projects.social.connections.destinations.list',
          },
        },
      ],
    },
  },
  'composer-destination-choice': selectRepeatedHostValue(
    'composer-destination-choice',
    'Card',
    'draft.targetId',
    'targetId',
  ),
  'composer-media-choice': selectRepeatedHostValue(
    'composer-media-choice',
    'Card',
    'draft.mediaId',
    'mediaId',
  ),
  'library-media-choice': selectRepeatedHostValue(
    'library-media-choice',
    'Card',
    'draft.mediaId',
    'mediaId',
  ),
  'composer-connection-provider': {
    componentId: 'composer-connection-provider',
    componentType: 'Text',
    props: { text: { value: { capability: 'runtime.repeat.item', path: 'provider' } } },
  },
  'composer-connection-account': {
    componentId: 'composer-connection-account',
    componentType: 'Text',
    props: { text: { value: { capability: 'runtime.repeat.item', path: 'accountId' } } },
  },
  'composer-destination-provider': {
    componentId: 'composer-destination-provider',
    componentType: 'Text',
    props: { text: { value: { capability: 'runtime.repeat.item', path: 'provider' } } },
  },
  'composer-destination-account': {
    componentId: 'composer-destination-account',
    componentType: 'Text',
    props: { text: { value: { capability: 'runtime.repeat.item', path: 'targetId' } } },
  },
  'composer-media-kind': {
    componentId: 'composer-media-kind',
    componentType: 'Text',
    props: { text: { value: { capability: 'runtime.repeat.item', path: 'kind' } } },
  },
  'composer-media-content-type': {
    componentId: 'composer-media-content-type',
    componentType: 'Text',
    props: { text: { value: { capability: 'runtime.repeat.item', path: 'contentType' } } },
  },
  'library-media-kind': {
    componentId: 'library-media-kind',
    componentType: 'Text',
    props: { text: { value: { capability: 'runtime.repeat.item', path: 'kind' } } },
  },
  'library-media-content-type': {
    componentId: 'library-media-content-type',
    componentType: 'Text',
    props: { text: { value: { capability: 'runtime.repeat.item', path: 'contentType' } } },
  },
  'composer-save-draft': invokeSocialOperation(
    'composer-save-draft',
    'projects.social.drafts.create',
    {
      title: sessionValue('draft.title', 'Design systems, in motion'),
      text: sessionValue('draft.text', 'A calmer way to coordinate every channel.'),
      mediaIds: {
        kind: 'array',
        items: [{ capability: 'state.social-media-manager', path: 'draft.mediaId' }],
      },
      destinations: {
        kind: 'array',
        items: [
          {
            kind: 'object',
            fields: {
              connectionId: {
                capability: 'state.social-media-manager',
                path: 'draft.connectionId',
              },
              targetId: { capability: 'state.social-media-manager', path: 'draft.targetId' },
              text: sessionValue('draft.text', 'A calmer way to coordinate every channel.'),
              mediaIds: {
                kind: 'array',
                items: [{ capability: 'state.social-media-manager', path: 'draft.mediaId' }],
              },
            },
          },
        ],
      },
    },
  ),
  'composer-update-draft': invokeSocialOperation(
    'composer-update-draft',
    'projects.social.drafts.update',
    {
      draftId: savedDraftValue('id'),
      expectedRevision: savedDraftValue('revision'),
      title: sessionValue('draft.title', 'Design systems, in motion'),
      text: sessionValue('draft.text', 'A calmer way to coordinate every channel.'),
      mediaIds: {
        kind: 'array',
        items: [{ capability: 'state.social-media-manager', path: 'draft.mediaId' }],
      },
      destinations: {
        kind: 'array',
        items: [
          {
            kind: 'object',
            fields: {
              connectionId: {
                capability: 'state.social-media-manager',
                path: 'draft.connectionId',
              },
              targetId: { capability: 'state.social-media-manager', path: 'draft.targetId' },
              text: sessionValue('draft.text', 'A calmer way to coordinate every channel.'),
              mediaIds: {
                kind: 'array',
                items: [{ capability: 'state.social-media-manager', path: 'draft.mediaId' }],
              },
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
    {
      draftId: savedDraftValue('id'),
      revision: savedDraftValue('revision'),
      destinationIndex: 0,
      runAt: sessionValue('schedule.runAt', '2026-12-18T09:00:00.000Z'),
    },
  ),
  'approval-open-design': navigate('approval-open-design', 'Button', '/approvals/design-systems'),
  'approval-approve-design': invokeSocialOperation(
    'approval-approve-design',
    'projects.social.publications.approval.resolve',
    {
      runId: {
        capability: 'api.social-manager.projects.social.publications.prepare',
        result: 'social-manager.projects.social.publications.prepare',
        path: 'id',
      },
      approved: true,
    },
  ),
  'schedule-confirm': invokeSocialOperation(
    'schedule-confirm',
    'projects.social.publications.schedule',
    {
      draftId: savedDraftValue('id'),
      revision: savedDraftValue('revision'),
      destinationIndex: 0,
      runAt: sessionValue('schedule.runAt', '2026-12-18T09:00:00.000Z'),
    },
  ),
  'schedule-result': {
    componentId: 'schedule-result',
    componentType: 'Text',
    props: {
      text: {
        value: {
          kind: 'fallback',
          value: {
            capability: 'api.social-manager.projects.social.publications.schedule',
            result: 'social-manager.projects.social.publications.schedule',
            path: 'id',
          },
          fallback: {
            kind: 'literal',
            value: 'No durable scheduling receipt has been returned yet.',
          },
        },
      },
    },
  },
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
  media: {
    assets: {
      'social-manager-flow-mark': {
        id: 'social-manager-flow-mark',
        name: 'Ankhorage Flow mark',
        kind: 'image',
        contentType: 'image/svg+xml',
        source: { kind: 'bundled', path: 'assets/images/svg/social-manager-flow-mark.svg' },
        metadata: { width: 32, height: 32 },
      },
    },
  },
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
          presentation: 'responsive',
          responsive: { compact: 'bottom', medium: 'rail', expanded: 'sidebar' },
          appearance: {
            background: { themeRole: 'navigation.background' },
            foreground: { themeRole: 'navigation.foreground' },
            divider: { themeRole: 'navigation.divider' },
            branding: { logo: { mediaId: 'social-manager-flow-mark' }, label: 'ankhorage/flow' },
            interaction: {
              selected: { themeRole: 'navigation.selected' },
              hover: { themeRole: 'navigation.hover' },
              pressed: { themeRole: 'navigation.pressed' },
              disabled: { themeRole: 'navigation.disabled' },
              focus: { themeRole: 'navigation.focus' },
            },
          },
          initialRouteName: 'calendar',
          routes: [
            {
              name: 'calendar',
              path: '/calendar',
              label: 'Calendar',
              icon: { name: 'calendar-month' },
              screenId: 'calendar',
            },
            {
              name: 'campaigns',
              path: '/campaigns',
              label: 'Campaigns',
              icon: { name: 'campaign' },
              screenId: 'campaigns',
            },
            {
              name: 'library',
              path: '/library',
              label: 'Assets',
              icon: { name: 'image' },
              screenId: 'library',
            },
            {
              name: 'approvals',
              path: '/approvals',
              label: 'Approvals',
              icon: { name: 'groups' },
              screenId: 'approvals',
            },
            {
              name: 'insights',
              path: '/insights',
              label: 'Analytics',
              icon: { name: 'bar-chart' },
              screenId: 'analytics',
            },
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
                  { value: 'facebook-login', label: 'Facebook Pages' },
                  { value: 'instagram-login', label: 'Instagram' },
                  { value: 'linkedin', label: 'LinkedIn' },
                  { value: 'pinterest', label: 'Pinterest' },
                ],
              },
            },
            action('onboarding-connect-provider', 'Connect provider'),
            copy(
              'onboarding-connection-attempt',
              'No provider authorization request has been started.',
              'bodySmall',
            ),
            action('onboarding-complete-provider', 'Complete local fixture connection'),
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
      dataLoaders: [
        {
          capability: 'api.social-manager.projects.social.publications.calendar.list',
          result: 'social-manager.projects.social.publications.calendar.list',
        },
        {
          capability: 'api.social-manager.projects.social.publications.scheduled.list',
          result: 'social-manager.projects.social.publications.scheduled.list',
        },
        {
          capability: 'api.social-manager.projects.social.connections.list',
          result: 'social-manager.projects.social.connections.list',
        },
        {
          capability: 'api.social-manager.projects.social.media.list',
          result: 'social-manager.projects.social.media.list',
        },
      ],
      root: {
        id: 'calendar-root',
        type: 'Screen',
        props: { scroll: true, width: 'wide' },
        children: [
          {
            id: 'workspace-header',
            type: 'View',
            props: {
              direction: { base: 'column', sm: 'row', md: 'row', lg: 'row', xl: 'row' },
              justify: 'space-between',
              gap: 'm',
            },
            children: [
              {
                id: 'workspace-heading',
                type: 'View',
                props: { gap: 'xs' },
                children: [
                  copy('workspace-brand', 'ankhorage/flow', 'bodySmall'),
                  heading('calendar-title', 'Social Media Manager', 1),
                  copy(
                    'calendar-subtitle',
                    'Plan, create and publish content across every channel.',
                    'lead',
                  ),
                ],
              },
              action('calendar-new-post', 'Create post'),
            ],
          },
          {
            id: 'workspace-navigation',
            type: 'Tabs',
            props: { defaultValue: 'calendar', accessibilityLabel: 'Workspace views' },
            children: [
              {
                id: 'workspace-navigation-list',
                type: 'TabList',
                props: { fill: true },
                children: [
                  {
                    id: 'workspace-overview-tab',
                    type: 'Tab',
                    props: { value: 'overview', label: 'Overview' },
                  },
                  {
                    id: 'workspace-calendar-tab',
                    type: 'Tab',
                    props: { value: 'calendar', label: 'Calendar' },
                  },
                  {
                    id: 'workspace-composer-tab',
                    type: 'Tab',
                    props: { value: 'composer', label: 'Composer' },
                  },
                  {
                    id: 'workspace-channels-tab',
                    type: 'Tab',
                    props: { value: 'channels', label: 'Channels' },
                  },
                ],
              },
            ],
          },
          {
            id: 'calendar-dashboard',
            type: 'Grid',
            props: {
              cols: { base: 1, sm: 1, md: 2, lg: 3, xl: 3 },
              gap: 'm',
              minItemWidth: { base: 280, sm: 280, md: 300, lg: 300, xl: 300 },
              accessibilityLabel: 'Social Media Manager workspace',
            },
            children: [
              card('calendar-dashboard-calendar', [
                heading('calendar-dashboard-title', 'Content calendar', 2),
                {
                  id: 'calendar-schedule',
                  type: 'Calendar',
                  props: {
                    defaultDisplayedDate: '2026-12-16',
                    view: 'week',
                    density: 'compact',
                    timeZone: 'Europe/Zurich',
                    weekStartsOn: 1,
                  },
                },
              ]),
              card('calendar-dashboard-composer', [
                heading('calendar-dashboard-composer-title', 'Create post', 2),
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
                heading('calendar-composer-channels-title', 'Connected channels', 3),
                {
                  id: 'calendar-composer-connections',
                  type: 'FlatList',
                  props: {
                    horizontal: true,
                    emptyText: 'Connect a provider to choose an authorized account.',
                  },
                  repeat: {
                    source: {
                      capability: 'api.social-manager.projects.social.connections.list',
                      result: 'social-manager.projects.social.connections.list',
                    },
                    itemAlias: 'connection',
                    keyPath: 'connectionId',
                  },
                  children: [
                    card('composer-connection-choice', [
                      copy('composer-connection-provider', 'Provider'),
                      copy('composer-connection-account', 'Authorized account'),
                    ]),
                  ],
                },
                heading('calendar-composer-media-title', 'Media library', 3),
                {
                  id: 'calendar-composer-media-grid',
                  type: 'FlatList',
                  props: {
                    horizontal: true,
                    emptyText: 'Upload media with the trusted host to select it here.',
                  },
                  repeat: {
                    source: {
                      capability: 'api.social-manager.projects.social.media.list',
                      result: 'social-manager.projects.social.media.list',
                    },
                    itemAlias: 'media',
                    keyPath: 'mediaId',
                  },
                  children: [
                    card('composer-media-choice', [
                      {
                        id: 'calendar-media-id',
                        type: 'Text',
                        props: { text: 'Host media' },
                      },
                      {
                        id: 'calendar-media-kind',
                        type: 'Text',
                        props: { text: 'Media' },
                      },
                    ]),
                  ],
                },
                action('composer-save-draft', 'Save draft'),
                action('composer-preview-draft', 'Preview draft'),
              ]),
              {
                id: 'calendar-dashboard-side',
                type: 'View',
                props: { gap: 'm' },
                children: [
                  card('calendar-dashboard-channels', [
                    heading('calendar-dashboard-channels-title', 'Connected channels', 2),
                    {
                      id: 'calendar-connected-channels',
                      type: 'FlatList',
                      props: {
                        horizontal: true,
                        emptyText: 'Connect a publishing provider to populate this workspace.',
                      },
                      repeat: {
                        source: {
                          capability: 'api.social-manager.projects.social.connections.list',
                          result: 'social-manager.projects.social.connections.list',
                        },
                        itemAlias: 'connection',
                        keyPath: 'connectionId',
                      },
                      children: [
                        card('calendar-connected-channel-card', [
                          copy('calendar-connected-channel-provider', 'Provider'),
                          copy(
                            'calendar-connected-channel-account',
                            'Authorized account',
                            'bodySmall',
                          ),
                        ]),
                      ],
                    },
                  ]),
                  card('calendar-dashboard-media', [
                    heading('calendar-dashboard-media-title', 'Media library', 2),
                    {
                      id: 'calendar-media-uploader',
                      type: 'Uploader',
                      props: {
                        type: 'image',
                        accept: 'image/*',
                        label: 'Select media',
                        helperText:
                          'Your selected image stays in this session until the trusted host receives an encoded upload.',
                      },
                    },
                    {
                      id: 'calendar-media-preview',
                      type: 'Image',
                      props: { alt: 'Selected media', height: 160, fit: 'cover', radius: 'm' },
                    },
                    {
                      id: 'calendar-media-grid',
                      type: 'FlatList',
                      props: {
                        horizontal: true,
                        emptyText: 'No host-backed media is available yet.',
                      },
                      repeat: {
                        source: {
                          capability: 'api.social-manager.projects.social.media.list',
                          result: 'social-manager.projects.social.media.list',
                        },
                        itemAlias: 'media',
                        keyPath: 'mediaId',
                      },
                      children: [
                        card('calendar-media-choice', [
                          {
                            id: 'calendar-library-media-id',
                            type: 'Text',
                            props: { text: 'Host media' },
                          },
                        ]),
                      ],
                    },
                  ]),
                ],
              },
            ],
          },
          {
            id: 'calendar-publication-table',
            type: 'DataTable',
            props: {
              rows: [],
              rowKey: 'id',
              density: 'compact',
              emptyTitle: 'No scheduled publications',
              emptyDescription:
                'Schedule an approved draft to populate the durable, host-owned publishing queue.',
              columns: [
                { id: 'id', header: 'Publication', accessor: 'id', minWidth: 180, sortable: true },
                {
                  id: 'runAt',
                  header: 'Scheduled for',
                  accessor: 'runAt',
                  minWidth: 210,
                  sortable: true,
                },
                {
                  id: 'status',
                  header: 'Status',
                  accessor: 'status',
                  minWidth: 120,
                  sortable: true,
                },
              ],
            },
          },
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
      dataLoaders: [
        {
          capability: 'api.social-manager.projects.social.media.list',
          result: 'social-manager.projects.social.media.list',
        },
      ],
      root: {
        id: 'library-root',
        type: 'Screen',
        props: { scroll: true, width: 'default' },
        children: [
          heading('library-title', 'Media library', 1),
          copy(
            'library-copy',
            'Choose provider-validated media for the active draft. The host owns uploads, bytes, and access policy.',
          ),
          {
            id: 'library-media-grid',
            type: 'FlatList',
            props: {
              horizontal: true,
              emptyText:
                'No host-owned media is available yet. Upload it through the trusted host, then return here.',
            },
            repeat: {
              source: {
                capability: 'api.social-manager.projects.social.media.list',
                result: 'social-manager.projects.social.media.list',
              },
              itemAlias: 'media',
              keyPath: 'mediaId',
            },
            children: [
              card('library-media-choice', [
                copy('library-media-kind', 'Media item'),
                copy('library-media-content-type', 'Provider-validated media'),
              ]),
            ],
          },
          action('library-compose', 'Compose with local preview'),
        ],
      },
    },
    composer: {
      id: 'composer',
      name: 'Composer',
      title: 'Compose post',
      description: 'Draft content locally before any provider-backed publishing step.',
      dataLoaders: [
        {
          capability: 'api.social-manager.projects.social.connections.list',
          result: 'social-manager.projects.social.connections.list',
        },
        {
          capability: 'api.social-manager.projects.social.media.list',
          result: 'social-manager.projects.social.media.list',
        },
      ],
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
          heading('composer-accounts-title', 'Connected channels', 2),
          {
            id: 'composer-connections',
            type: 'FlatList',
            props: {
              horizontal: true,
              emptyText: 'Connect a provider to choose an authorized account.',
            },
            repeat: {
              source: {
                capability: 'api.social-manager.projects.social.connections.list',
                result: 'social-manager.projects.social.connections.list',
              },
              itemAlias: 'connection',
              keyPath: 'connectionId',
            },
            children: [
              card('composer-connection-choice', [
                copy('composer-connection-provider', 'Provider'),
                copy('composer-connection-account', 'Authorized account'),
              ]),
            ],
          },
          heading('composer-destinations-title', 'Authorized destination', 2),
          {
            id: 'composer-destinations',
            type: 'FlatList',
            props: {
              horizontal: true,
              emptyText: 'Choose an account to discover its publishing destinations.',
            },
            repeat: {
              source: {
                capability: 'api.social-manager.projects.social.connections.destinations.list',
                result: 'social-manager.projects.social.connections.destinations.list',
              },
              itemAlias: 'destination',
              keyPath: 'targetId',
            },
            children: [
              card('composer-destination-choice', [
                copy('composer-destination-provider', 'Provider destination'),
                copy('composer-destination-account', 'Authorized target'),
              ]),
            ],
          },
          heading('composer-media-title', 'Media library', 2),
          {
            id: 'composer-media-grid',
            type: 'FlatList',
            props: {
              horizontal: true,
              emptyText: 'Upload media in the trusted host to select it here.',
            },
            repeat: {
              source: {
                capability: 'api.social-manager.projects.social.media.list',
                result: 'social-manager.projects.social.media.list',
              },
              itemAlias: 'media',
              keyPath: 'mediaId',
            },
            children: [
              card('composer-media-choice', [
                copy('composer-media-kind', 'Media item'),
                copy('composer-media-content-type', 'Provider-validated media'),
              ]),
            ],
          },
          card('composer-provider-state', [
            copy(
              'composer-provider-copy',
              'Save an exact host-owned draft with a connected account and destination. The host validates provider capabilities before it prepares a preview.',
            ),
          ]),
          action('composer-save-draft', 'Save draft'),
          action('composer-update-draft', 'Update saved draft'),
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
            id: 'schedule-run-at',
            type: 'TextInput',
            props: {
              label: 'Publish at (UTC)',
              value: '2026-12-18T09:00:00.000Z',
              helperText:
                'Use one RFC 3339 UTC instant so the trusted host can schedule the exact requested time.',
            },
          },
          copy(
            'schedule-boundary',
            'Scheduling requests an exact host-owned approval and Flow run. Only its durable receipt can confirm delivery.',
          ),
          action('schedule-confirm', 'Add to scheduled queue'),
          copy(
            'schedule-result',
            'No durable scheduling receipt has been returned yet.',
            'bodySmall',
          ),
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
