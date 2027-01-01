import type {
  AppManifest,
  BindingCondition,
  BindingCollectionItemEnrichment,
  BindingExpression,
  BindingInputMap,
  BindingInvocation,
  BindingValue,
  ComponentDataBindingRegistry,
  EventBinding,
  InternalRestApiDefinition,
  ScreenSpec,
  UiNode,
} from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';

import { createValidatedManifest } from '../../../../internal/createValidatedManifest';
import { createLocalInfra } from '../../../../internal/defaults';
import { createHeadingNode } from '../../../../internal/createHeadingNode.js';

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
  'projects.social.content.list': {
    intent: 'read',
    method: 'GET',
    path: '/content',
    response: { status: 200, contentType: 'application/json', schema: contentListSchema() },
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
    request: draftUpdateRequest(),
    response: { status: 200, contentType: 'application/json', schema: draftSchema() },
  },
  'projects.social.drafts.delete': {
    intent: 'delete',
    method: 'DELETE',
    path: '/drafts/:draftId',
    request: pathRequest('draftId'),
    response: { status: 204 },
    conflictError: {
      codePath: 'error.code',
      codes: ['draft_has_active_publication', 'draft_busy'],
    },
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
        properties: {
          contentType: { type: 'string' },
          name: { type: 'string' },
          base64: { type: 'string' },
        },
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
    request: analyticsCapabilitiesRequest(),
    response: { status: 200, contentType: 'application/json', schema: analyticsSchema(false) },
    validationError: analyticsValidationError(),
  },
  'projects.social.analytics.retrieve': {
    intent: 'create',
    method: 'POST',
    path: '/analytics',
    request: analyticsRetrieveRequest(),
    response: { status: 200, contentType: 'application/json', schema: analyticsSchema(true) },
    validationError: analyticsValidationError(),
  },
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
    response: {
      status: 200,
      contentType: 'application/json',
      schema: {
        type: 'object',
        required: ['connection'],
        properties: { connection: connectionSchema() },
      },
    },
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
    request: publicationScheduleRequest(),
    validationError: publicationScheduleValidationError(),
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
    required: ['mediaId', 'name', 'kind', 'contentType', 'byteLength', 'createdAt'],
    properties: {
      mediaId: { type: 'string' as const },
      name: { type: 'string' as const },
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

/*** Declare the owner-owned flat Content Hub projection without inventing publication fields. */
function contentListSchema() {
  return {
    type: 'array' as const,
    items: {
      type: 'object' as const,
      required: ['id', 'kind', 'draftId', 'revision', 'title', 'mediaIds'],
      properties: {
        channel: { type: 'string' as const },
        provider: { type: 'string' as const },
        destination: { type: 'string' as const },
        destinationIndex: { type: 'integer' as const },
        approvalStatus: {
          type: 'string' as const,
          enum: ['pending', 'approved', 'rejected', 'expired', 'cancelled'],
        },
        draftId: { type: 'string' as const },
        id: { type: 'string' as const },
        runId: { type: 'string' as const },
        kind: { type: 'string' as const, enum: ['draft', 'publication'] },
        mediaIds: { type: 'array' as const, items: { type: 'string' as const } },
        plannedAt: { type: 'string' as const, format: 'date-time' },
        revision: { type: 'integer' as const },
        status: { type: 'string' as const },
        title: { type: 'string' as const },
        updatedAt: { type: 'string' as const, format: 'date-time' },
      },
    },
  };
}

/*** Project the Calendar's host-owned publication events into the reactive queue and approval rows. */
function scheduledPublicationRows(): BindingExpression {
  return {
    kind: 'fallback',
    value: {
      kind: 'project',
      source: {
        capability: 'api.social-manager.projects.social.publications.calendar.list',
        result: 'social-manager.projects.social.publications.calendar.list',
      },
      fields: {
        approval: 'metadata.approvalStatus',
        channel: 'metadata.channel',
        id: 'id',
        plannedAt: 'range.start',
        provider: 'metadata.provider',
        status: 'metadata.publicationStatus',
        thumbnail: 'metadata.media.url',
        title: 'title',
      },
    },
    fallback: { kind: 'literal', value: [] },
  };
}

/*** Project the authoritative flat Content Hub rows into the rendered table shape. */
function contentRows(): BindingExpression {
  const search = {
    kind: 'fallback' as const,
    value: stateValue('content.search'),
    fallback: literal(''),
  };
  const status = sessionValue('content.status', 'all');
  const rows = {
    kind: 'project' as const,
    source: slotValue('projects.social.content.list', SLOTS.content),
    fields: {
      channel: 'channel',
      approvalStatus: 'approvalStatus',
      draftId: 'draftId',
      id: 'id',
      kind: 'kind',
      mediaIds: 'mediaIds',
      plannedAt: 'plannedAt',
      provider: 'provider',
      revision: 'revision',
      status: 'status',
      thumbnail: 'media.url',
      title: 'title',
    },
    fallbacks: { status: ['kind'] },
  };
  const by = (rules: readonly { path: string; value: BindingExpression }[]): BindingExpression => ({
    kind: 'filter',
    source: rows,
    rules: [
      ...rules,
      {
        path: 'title',
        value: search,
        when: { source: search, operator: 'neq', value: literal('') },
      },
    ],
  });
  return {
    kind: 'lookup',
    source: status,
    cases: [
      { key: 'drafts', value: by([{ path: 'kind', value: literal('draft') }]) },
      {
        key: 'scheduled',
        value: by([
          { path: 'kind', value: literal('publication') },
          { path: 'status', value: literal('pending') },
        ]),
      },
      {
        key: 'published',
        value: by([
          { path: 'kind', value: literal('publication') },
          { path: 'status', value: literal('succeeded') },
        ]),
      },
    ],
    fallback: by([]),
  };
}

/*** Enrich the first attached media item for each Content Hub row with its authenticated URI. */
function contentListEnrichment(): BindingCollectionItemEnrichment {
  return {
    path: '',
    item: {
      capability: apiCapability('projects.social.media.content'),
      input: {
        mediaId: { capability: 'runtime.repeat.item' as Capability['id'], path: 'mediaIds.0' },
      },
      result: 'media',
    },
  };
}

/*** Attach the first pinned media item of each Calendar event without touching its host metadata. */
function calendarListEnrichment(): BindingCollectionItemEnrichment {
  return {
    path: '',
    targetPath: 'metadata.media',
    item: {
      capability: apiCapability('projects.social.media.content'),
      input: {
        mediaId: {
          capability: 'runtime.repeat.item' as Capability['id'],
          path: 'metadata.mediaIds.0',
        },
      },
      result: 'media',
    },
  };
}

/*** Read the host Calendar events with their authenticated media attached to each record. */
function calendarListInvocation(): BindingInvocation {
  return {
    capability: apiCapability('projects.social.publications.calendar.list'),
    enrich: calendarListEnrichment(),
    result: SLOTS.calendar,
  };
}

/*** Read the authoritative Content Hub rows with their first pinned media. */
function contentInvocation(): BindingInvocation {
  return {
    capability: apiCapability('projects.social.content.list'),
    enrich: contentListEnrichment(),
    result: SLOTS.content,
  };
}

/*** Keep only the runs whose approval the host still reports as pending, due or not. */
function pendingApprovalRows(): BindingExpression {
  return {
    kind: 'filter',
    source: scheduledPublicationRows(),
    rules: [{ path: 'approval', value: literal('pending') }],
  };
}

/*** Resolve the selected request only while it is still pending. */
function selectedApprovalRows(): BindingExpression {
  return {
    kind: 'filter',
    source: pendingApprovalRows(),
    rules: [{ path: 'id', value: withFallback(stateValue('approval.runId'), '') }],
  };
}

/*** Resolve the content row that pins the draft revision and destination of one run. */
function publicationContentRows(runId: BindingExpression): BindingExpression {
  return {
    kind: 'filter',
    source: withFallback(slotValue('projects.social.content.list', SLOTS.content), []),
    rules: [{ path: 'runId', value: runId }],
  };
}

/*** Project host Calendar events without discarding their lifecycle metadata or enriched media. */
function calendarPublicationEvents(): BindingExpression {
  return {
    kind: 'fallback',
    value: {
      kind: 'project',
      source: {
        capability: 'api.social-manager.projects.social.publications.calendar.list',
        result: 'social-manager.projects.social.publications.calendar.list',
      },
      fields: {
        id: 'id',
        metadata: 'metadata',
        range: 'range',
        status: 'status',
        title: 'title',
      },
    },
    fallback: { kind: 'literal', value: [] },
  };
}

/*** Declare one caller-owned connection projection without authorization material. */
function connectionSchema() {
  return {
    type: 'object' as const,
    required: [
      'authorizationProvenance',
      'connectionId',
      'provider',
      'accountId',
      'status',
      'scopes',
      'revision',
    ],
    properties: {
      authorizationProvenance: {
        type: 'string' as const,
        enum: ['local-fixture', 'provider', 'unknown'],
      },
      connectionId: { type: 'string' as const },
      provider: { type: 'string' as const },
      accountId: { type: 'string' as const },
      status: { type: 'string' as const },
      scopes: { type: 'array' as const, items: { type: 'string' as const } },
      revision: { type: 'string' as const },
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
      required: ['granted', 'target'],
      properties: {
        granted: { type: 'boolean' as const },
        target: {
          type: 'object' as const,
          required: ['connectionId', 'provider', 'accountId', 'targetId'],
          properties: {
            connectionId: { type: 'string' as const },
            provider: { type: 'string' as const },
            accountId: { type: 'string' as const },
            targetId: { type: 'string' as const },
          },
        },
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

/*** Declare the optimistic-revision update accepted by the server-owned draft store. */
function draftUpdateRequest() {
  return {
    contentType: 'application/json',
    parameters: [pathParameter('draftId')],
    schema: {
      type: 'object' as const,
      required: ['expectedRevision', 'content'],
      properties: {
        expectedRevision: { type: 'integer' as const },
        content: draftRequest().schema,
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

/*** Declare the caller-scoped draft listing with the publication attempts the host attaches. */
function draftListSchema() {
  const draft = draftSchema();
  return {
    type: 'array' as const,
    items: {
      ...draft,
      properties: {
        ...draft.properties,
        publications: { type: 'array' as const, items: draftPublicationSchema() },
      },
    },
  };
}

/*** Declare one immutable publication attempt of a listed draft. */
function draftPublicationSchema() {
  return {
    type: 'object' as const,
    required: ['runId', 'draftId', 'revision', 'destinationIndex', 'title', 'status'],
    properties: {
      runId: { type: 'string' as const },
      draftId: { type: 'string' as const },
      revision: { type: 'integer' as const },
      destinationIndex: { type: 'integer' as const },
      destination: { type: 'string' as const },
      connectionId: { type: 'string' as const },
      title: { type: 'string' as const },
      provider: { type: 'string' as const },
      channel: { type: 'string' as const },
      status: { type: 'string' as const },
      plannedAt: { type: 'string' as const, format: 'date-time' },
      mediaIds: { type: 'array' as const, items: { type: 'string' as const } },
      receipt: { type: 'object' as const },
    },
  };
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

/*** Declare the host's local civil schedule request; the host alone resolves it to an instant. */
function publicationScheduleRequest() {
  const { contentType, schema } = publicationRequest(false);
  return {
    contentType,
    schema: {
      ...schema,
      required: [...schema.required, 'localDate', 'localTime', 'timeZone'],
      properties: {
        ...schema.properties,
        localDate: { type: 'string' as const, format: 'date' },
        localTime: { type: 'string' as const },
        timeZone: { type: 'string' as const },
      },
    },
  };
}

/*** Allow only the local-schedule rejection codes declared by the Projects host to become bindable. */
function publicationScheduleValidationError() {
  return {
    codePath: 'error.code',
    codes: [
      'invalid_local_time',
      'invalid_time_zone',
      'nonexistent_local_time',
      'ambiguous_local_time',
      'past_local_time',
    ],
  };
}

/*** Declare the fields of the two exclusive Projects analytics selections: account or publication. */
function analyticsSelectionProperties() {
  return {
    connectionId: { type: 'string' as const },
    targetId: { type: 'string' as const },
    draftId: { type: 'string' as const },
    revision: { type: 'integer' as const },
    destinationIndex: { type: 'integer' as const },
    contentId: { type: 'string' as const },
  };
}

/*** Declare the capability query; the host requires exactly one selection and native metric names. */
function analyticsCapabilitiesRequest() {
  return {
    parameters: [
      ...Object.entries(analyticsSelectionProperties()).map(([name, schema]) => ({
        name,
        location: 'query' as const,
        schema,
      })),
      {
        name: 'providerMetricIds',
        location: 'query' as const,
        required: true,
        schema: { type: 'array' as const, items: { type: 'string' as const } },
      },
    ],
  };
}

/*** Declare the retrieval body with its freshness policy and optional reporting window. */
function analyticsRetrieveRequest() {
  return {
    contentType: 'application/json',
    schema: {
      type: 'object' as const,
      required: ['providerMetricIds', 'maximumAgeMs'],
      properties: {
        ...analyticsSelectionProperties(),
        providerMetricIds: { type: 'array' as const, items: { type: 'string' as const } },
        maximumAgeMs: { type: 'integer' as const },
        window: {
          type: 'object' as const,
          required: ['startedAt', 'endedAt'],
          properties: {
            startedAt: { type: 'string' as const, format: 'date-time' },
            endedAt: { type: 'string' as const, format: 'date-time' },
          },
        },
      },
    },
  };
}

/*** Declare Social capability entries, or the observations that add window and freshness. */
function analyticsSchema(observed: boolean) {
  const text = { type: 'string' as const };
  const timestamp = { type: 'string' as const, format: 'date-time' };
  return {
    type: 'array' as const,
    items: {
      type: 'object' as const,
      required: [
        'provenance',
        'metric',
        'availability',
        ...(observed ? ['window', 'retrievedAt', 'freshness'] : []),
      ],
      properties: {
        provenance: {
          type: 'object' as const,
          required: ['tenantId', 'provider', 'accountId', 'targetId'],
          properties: {
            tenantId: text,
            provider: text,
            accountId: text,
            targetId: text,
            contentId: text,
          },
        },
        metric: {
          type: 'object' as const,
          required: ['providerMetricId', 'meaning', 'unit'],
          properties: { providerMetricId: text, meaning: text, unit: text },
        },
        availability: {
          type: 'object' as const,
          required: ['kind'],
          properties: {
            kind: text,
            value: { type: 'number' as const },
            basis: text,
            reason: text,
            missingScopes: { type: 'array' as const, items: text },
          },
        },
        ...(observed
          ? {
              window: {
                type: 'object' as const,
                required: ['startedAt', 'endedAt'],
                properties: { startedAt: timestamp, endedAt: timestamp },
              },
              retrievedAt: timestamp,
              freshness: text,
            }
          : {}),
      },
    },
  };
}

/*** Make only the host's rejected-selection code bindable; other failures stay redacted. */
function analyticsValidationError() {
  return { codePath: 'error.code', codes: ['invalid_social_capability_request'] };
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

const STATE_PREFIX = 'social-media-manager';

/*** The single composer editor of an application instance; editor switches drain it first. */
const EDITOR_SEQUENCE = 'social-media-manager.composer';
const AUTOSAVE_DELAY_MS = 800;
const CONTENT_REFRESH_SEQUENCE = 'social-media-manager.content-list';
/** Display names for the Social provider codes the host pins on publications. */
const SOCIAL_PROVIDER_LABELS = {
  facebook: 'Facebook Pages',
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  pinterest: 'Pinterest',
};
/** Display names for draft rows and the durable publication run statuses. */
const PUBLICATION_STATUS_LABELS = {
  cancelled: 'Cancelled',
  draft: 'Draft',
  failed: 'Failed',
  pending: 'Scheduled',
  running: 'Publishing',
  succeeded: 'Published',
  timed_out: 'Timed out',
  waiting_for_approval: 'Awaiting approval',
};
/** Run progress shown beside a separate approval column, which alone speaks for the decision. */
const RUN_PROGRESS_LABELS = { ...PUBLICATION_STATUS_LABELS, waiting_for_approval: 'Not published' };
/** Display names for the host's exact approval decisions. */
const APPROVAL_LABELS = {
  approved: 'Approved',
  cancelled: 'Cancelled',
  expired: 'Approval expired',
  pending: 'Awaiting approval',
  rejected: 'Rejected',
};
/** Display names for the delegated-authorization providers of host connections. */
const CONNECTION_PROVIDER_LABELS = {
  'facebook-login': 'Facebook Pages',
  'instagram-login': 'Instagram',
  linkedin: 'LinkedIn',
  pinterest: 'Pinterest',
};
/** Platform symbols of connection providers and publication providers. */
const PROVIDER_ICONS = {
  facebook: { name: 'logo-facebook', provider: 'Ionicons' },
  'facebook-login': { name: 'logo-facebook', provider: 'Ionicons' },
  instagram: { name: 'logo-instagram', provider: 'Ionicons' },
  'instagram-login': { name: 'logo-instagram', provider: 'Ionicons' },
  linkedin: { name: 'logo-linkedin', provider: 'Ionicons' },
  pinterest: { name: 'logo-pinterest', provider: 'Ionicons' },
} as const;
const ADD_ICON = { name: 'add', provider: 'Ionicons' };
const CONNECTION_STATUS_COLORS = {
  connected: 'success',
  disconnected: 'neutral',
  'reconnect-required': 'warning',
};
const UNCONNECTED_STATUS_COLORS = { 'Not connected': 'neutral' };
const CONNECTION_HEALTH_COLORS = {
  active: 'success',
  expired: 'danger',
  'missing-scope': 'warning',
  'provider-unavailable': 'warning',
  'reconnect-required': 'warning',
  revoked: 'danger',
};
const PUBLICATION_STATUS_COLORS = {
  cancelled: 'neutral',
  draft: 'neutral',
  failed: 'danger',
  pending: 'warning',
  running: 'info',
  succeeded: 'success',
  timed_out: 'danger',
  waiting_for_approval: 'warning',
};
const APPROVAL_STATUS_COLORS = {
  approved: 'success',
  cancelled: 'neutral',
  expired: 'warning',
  pending: 'warning',
  rejected: 'danger',
};
const COMPOSER_STATUS_COLORS = {
  Approved: 'success',
  Published: 'success',
  'Awaiting approval': 'warning',
  'Approval expired': 'warning',
  'Timed out': 'danger',
  Rejected: 'danger',
  Failed: 'danger',
  'Draft · Save failed': 'danger',
};
const CONNECTION_PROVIDER_OPTIONS = Object.entries(CONNECTION_PROVIDER_LABELS).map(
  ([value, label]) => ({ value, label }),
);
/** Display names for the durable status of one host connection. */
const CONNECTION_STATUS_LABELS = {
  connected: 'Connected',
  disconnected: 'Disconnected',
  'reconnect-required': 'Reconnect needed',
};
/** Display names for the host-confirmed authorization health. */
const CONNECTION_HEALTH_LABELS = {
  active: 'Healthy',
  expired: 'Expired',
  'missing-scope': 'Permissions missing',
  'provider-unavailable': 'Provider unavailable',
  'reconnect-required': 'Reconnect needed',
  revoked: 'Access revoked',
};
/** Display names for how the host recorded the authorization of one connection. */
const CONNECTION_PROVENANCE_LABELS = {
  'local-fixture': 'Local test account',
  provider: 'Provider account',
  unknown: 'Unknown origin',
};
const CONNECTION_PROVENANCE_DESCRIPTIONS = {
  'local-fixture': 'A test account on the local host. Nothing is sent to a real platform.',
  provider: 'Authorized with the platform.',
};
const UNKNOWN_PROVENANCE_DESCRIPTION =
  'The host has no record of how this account was authorized and will not use it. Select Reconnect to authorize it again.';
/** The released trusted-host protocol of local development fixtures. */
const LOCAL_FIXTURE_AUTHORIZATION_URL = 'local-fixture://social-manager/authorize/';
const SIGNATURE_SEPARATOR = '\u001f';
const EMPTY_SIGNATURE = `${SIGNATURE_SEPARATOR.repeat(4)}0`;
const DRAFT_WRITES = ['projects.social.drafts.create', 'projects.social.drafts.update'] as const;

/*** Name the Runtime result slots that connect host responses to later workspace actions. */
const SLOTS = {
  approval: 'social-manager.publication.approval',
  approvalDecision: 'social-manager.approval.decision',
  approvalPreview: 'social-manager.approval.preview',
  analyticsCapabilities: 'social-manager.projects.social.analytics.capabilities',
  analyticsDestinations: 'social-manager.analytics.destinations',
  analyticsObservations: 'social-manager.projects.social.analytics.retrieve',
  calendar: 'social-manager.projects.social.publications.calendar.list',
  cancellation: 'social-manager.publication.cancellation',
  complete: 'social-manager.projects.social.connections.complete',
  content: 'social-manager.projects.social.content.list',
  connect: 'social-manager.projects.social.connections.connect',
  connections: 'social-manager.projects.social.connections.list',
  destinations: 'social-manager.projects.social.connections.destinations.list',
  disconnect: 'social-manager.projects.social.connections.disconnect',
  draft: 'social-manager.draft.current',
  draftCreated: 'social-manager.draft.created',
  draftDeleted: 'social-manager.draft.deleted',
  draftUpdated: 'social-manager.draft.updated',
  drafts: 'social-manager.projects.social.drafts.list',
  execution: 'social-manager.publication.execution',
  history: 'social-manager.projects.social.publications.history.list',
  media: 'social-manager.projects.social.media.list',
  mediaContent: 'social-manager.library.media.content',
  mediaDetail: 'social-manager.library.media.detail',
  preview: 'social-manager.preview.current',
  publication: 'social-manager.publication.current',
  receipts: 'social-manager.projects.social.publications.receipts.list',
  health: 'social-manager.channel.health',
  refresh: 'social-manager.projects.social.connections.refresh',
  scheduled: 'social-manager.projects.social.publications.scheduled.list',
  selectedMediaContent: 'social-manager.content.selected-media',
  upload: 'social-manager.projects.social.media.upload',
} as const;

type SocialOperationId = keyof typeof SOCIAL_MANAGER_OPERATIONS;

/*** Address one declared Projects operation through the generated Runtime capability namespace. */
function apiCapability(operationId: SocialOperationId): Capability['id'] {
  return `api.social-manager.${operationId}` as Capability['id'];
}

/*** Read one value from a host response retained under a named Runtime result slot. */
function slotValue(operationId: SocialOperationId, slot: string, path?: string): BindingExpression {
  return {
    capability: apiCapability(operationId),
    result: slot,
    ...(path === undefined ? {} : { path }),
  };
}

/*** Read a controlled session value without a first-render fallback. */
function stateValue(path: string): BindingExpression {
  return { capability: `state.${STATE_PREFIX}` as Capability['id'], path };
}

/*** Read a field of the current repeated host response item. */
function itemValue(path?: string): BindingExpression {
  return {
    capability: 'context.item' as Capability['id'],
    ...(path === undefined ? {} : { path }),
  };
}

/*** Read a controlled session value while preserving an explicit first-render sample. */
function sessionValue(path: string, fallback: BindingValue): BindingExpression {
  return {
    kind: 'fallback',
    value: stateValue(path),
    fallback: { kind: 'literal', value: fallback },
  };
}

/*** Read an optional expression and fall back to authored copy before the host responds. */
function withFallback(value: BindingExpression, fallback: BindingValue): BindingExpression {
  return { kind: 'fallback', value, fallback: { kind: 'literal', value: fallback } };
}

/*** Build one literal expression. */
function literal(value: BindingValue): BindingExpression {
  return { kind: 'literal', value };
}

/*** Address one thumbnail held in session state by its immutable media identity. */
function thumbnailPath(mediaId: BindingExpression): BindingExpression {
  return { kind: 'array', items: [literal(STATE_PREFIX), literal('thumbnail'), mediaId] };
}

/*** Match the selected session identity against the current repeated host response item. */
function isSelected(itemPath: string, selectedStatePath: string): BindingExpression {
  return {
    kind: 'lookup',
    source: {
      kind: 'transform',
      value: {
        kind: 'filter',
        source: { kind: 'array', items: [itemValue()] },
        rules: [{ path: itemPath, value: stateValue(selectedStatePath) }],
      },
      transforms: ['length'],
    },
    cases: [{ key: 1, value: literal(true) }],
    fallback: literal(false),
  };
}

/*** Fill the button of the selected choice and outline every other one. */
function choiceVariant(selected: BindingExpression): BindingExpression {
  return {
    kind: 'lookup',
    source: selected,
    cases: [{ key: true, value: literal('solid') }],
    fallback: literal('outline'),
  };
}

/*** Translate one raw publication value for text components, keeping the raw value untouched. */
function valueLabel(
  source: BindingExpression,
  labels: Readonly<Record<string, string>>,
  fallback: string,
): BindingExpression {
  return {
    kind: 'lookup',
    source,
    cases: Object.entries(labels).map(([key, label]) => ({ key, value: literal(label) })),
    fallback: literal(fallback),
  };
}

/*** Map the released provider identity of a repeated host item to its operator-facing channel name. */
function providerLabel(source: BindingExpression, fallback = 'Channel'): BindingExpression {
  return valueLabel(source, CONNECTION_PROVIDER_LABELS, fallback);
}

/*** Resolve the platform symbol name of a connection or publication provider. */
function providerIconName(source: BindingExpression): BindingExpression {
  return valueLabel(
    source,
    Object.fromEntries(Object.entries(PROVIDER_ICONS).map(([key, icon]) => [key, icon.name])),
    'share-social-outline',
  );
}

/*** Resolve the Button icon of a connection provider. */
function providerButtonIcon(source: BindingExpression): BindingExpression {
  return {
    kind: 'lookup',
    source,
    cases: Object.entries(PROVIDER_ICONS).map(([key, value]) => ({
      key,
      value: literal(value),
    })),
    fallback: literal({ name: 'share-social-outline', provider: 'Ionicons' }),
  };
}

/*** Colour a status by its meaning; unknown values stay neutral. */
function statusColor(
  source: BindingExpression,
  colors: Readonly<Record<string, string>>,
): BindingExpression {
  return valueLabel(source, colors, 'neutral');
}

/*** Create explanatory copy, including explicit provider and runtime limitations. */
function copy(
  id: string,
  text: string,
  variant: 'body' | 'bodySmall' | 'lead' | 'caption' | 'label' = 'body',
  extra: Record<string, unknown> = {},
): UiNode {
  return { id, type: 'Text', props: { text, variant, ...extra } };
}

/*** Create a touch-sized action without inventing a provider-backed result. */
function action(
  id: string,
  label: string,
  options: {
    variant?: 'solid' | 'outline' | 'ghost' | 'soft';
    size?: 's' | 'm' | 'l';
    disabled?: boolean;
    leadingIcon?: Record<string, string>;
    trailingIcon?: Record<string, string>;
    color?: 'danger' | 'neutral' | 'primary';
  } = {},
): UiNode {
  return {
    id,
    type: 'Button',
    props: {
      children: label,
      variant: options.variant ?? 'solid',
      size: options.size ?? 'm',
      disabled: options.disabled ?? false,
      ...(options.color === undefined ? {} : { color: options.color }),
      ...(options.leadingIcon === undefined ? {} : { leadingIcon: options.leadingIcon }),
      ...(options.trailingIcon === undefined ? {} : { trailingIcon: options.trailingIcon }),
    },
  };
}

/*** Create one compact elevated surface for the light lavender workspace shell. */
function card(
  id: string,
  children: readonly UiNode[],
  props: Record<string, unknown> = {},
): UiNode {
  return {
    id,
    type: 'Card',
    props: { padding: 'm', radius: 'l', tone: 'default', ...props },
    children: [...children],
  };
}

/*** Create one vertical or horizontal layout region. */
function view(id: string, props: Record<string, unknown>, children: readonly UiNode[]): UiNode {
  return {
    id,
    type: 'View',
    props,
    children: [...children],
  };
}

/*** Create a workspace card header: title and optional trailing content. */
function sectionHeader(id: string, title: string, trailing: readonly UiNode[] = []): UiNode {
  return view(
    `${id}-header`,
    { direction: 'row', align: 'center', justify: 'space-between', gap: 's' },
    [createHeadingNode(`${id}-title`, title, 3), ...trailing],
  );
}

/*** Create one labelled group inside the composer. */
function field(id: string, label: string, children: readonly UiNode[]): UiNode {
  return view(id, { gap: 'xs' }, [copy(`${id}-label`, label, 'label'), ...children]);
}

/*** Create the shared owner-rendered workspace header without adding application-specific navigation. */
function workspaceAppBar(
  id: string,
  title = 'Social Media Manager',
  inverted = false,
  actions: readonly UiNode[] = [],
): UiNode {
  return {
    id,
    type: 'AppBar',
    props: {
      divider: true,
      inverted,
      safeAreaTop: true,
      title,
      ...(inverted ? { subtitle: 'Social Media Manager' } : {}),
    },
    slots: {
      branding: [inverted ? brandMark(`${id}-brand-mark`) : workspaceIcon(`${id}-icon`)],
      actions: [
        ...actions,
        {
          id: 'social-manager-sign-out',
          type: 'Button',
          props: { children: 'Sign out', variant: 'ghost' },
        },
      ],
    },
  };
}

/*** Create the product mark shown beside the inverted compact More header. */
function brandMark(id: string): UiNode {
  return {
    id,
    type: 'Image',
    props: {
      alt: 'Social Media Manager',
      fit: 'contain',
      height: 32,
      width: 32,
      source: { mediaId: 'social-manager-flow-mark' },
    },
  };
}

/*** Create the layered workspace symbol that leads the light workspace header. */
function workspaceIcon(id: string): UiNode {
  return svgIcon(id, 'social-manager-workspace-icon', 28, 'primary');
}

/*** Reference one bundled SVG symbol with a theme-owned color. */
function svgIcon(id: string, mediaId: string, size: number, color: string): UiNode {
  return { id, type: 'Icon', props: { source: { mediaId }, size, color } };
}

/*** Create one More destination whose whole surface navigates to its canonical route. */
function destinationCard(id: string, label: string, description: string): UiNode {
  return {
    id,
    type: 'Card',
    props: { padding: 'm', flex: { base: 0, lg: 1 }, minWidth: { base: 0, lg: 420 } },
    children: [
      view(`${id}-content`, { direction: 'row', align: 'center', gap: 'm' }, [
        {
          id: `${id}-art`,
          type: 'Image',
          props: {
            alt: '',
            fit: 'contain',
            height: 72,
            width: 96,
            source: { mediaId: `social-manager-${id}-art` },
          },
        },
        view(`${id}-labels`, { gap: 'xs', flex: 1, minWidth: 0 }, [
          createHeadingNode(`${id}-title`, label, 3),
          copy(`${id}-description`, description, 'bodySmall', { emphasis: 'muted' }),
        ]),
        svgIcon(`${id}-chevron`, 'social-manager-chevron-icon', 20, 'primary'),
      ]),
    ],
  };
}

/*** Keep the workspace header edge to edge above the padded, width-constrained screen content. */
function workspaceRoot(
  id: string,
  appBar: UiNode,
  props: Record<string, unknown>,
  children: readonly UiNode[],
): UiNode {
  return view(`${id}-root`, { flex: 1, minHeight: 0 }, [
    appBar,
    {
      id: `${id}-screen`,
      type: 'Screen',
      props: {
        ...props,
        background: 'background',
        safeArea: ['left', 'right', 'bottom'],
      },
      children: [...children],
    },
  ]);
}

/*** Head a More child with a way back on the widths where primary navigation only offers More. */
function moreChildRoot(
  id: string,
  props: Record<string, unknown>,
  children: readonly UiNode[],
): UiNode {
  const compactBar = workspaceAppBar(`${id}-compact-header`);
  const backBar: UiNode = {
    ...compactBar,
    slots: {
      leading: [
        {
          id: `${id}-back`,
          type: 'IconButton',
          props: { iconName: 'chevron-back', label: 'Back', variant: 'ghost' },
        },
      ],
    },
  };
  return view(`${id}-root`, { flex: 1, minHeight: 0 }, [
    view(`${id}-header`, {}, [
      view(`${id}-header-compact`, { when: { base: true, lg: false } }, [backBar]),
      view(`${id}-header-wide`, { when: { base: false, lg: true } }, [
        workspaceAppBar(`${id}-workspace-header`),
      ]),
    ]),
    {
      id: `${id}-screen`,
      type: 'Screen',
      props: { ...props, background: 'background', safeArea: ['left', 'right', 'bottom'] },
      children: [...children],
    },
  ]);
}

/***
 * Show a table's columns from medium widths up and the same rows as one stacked column below, so
 * narrow screens never scroll sideways. The narrow copy shares the bindings of the wide table.
 */
function responsiveTable(
  table: UiNode,
  header: string,
  cells: readonly object[],
  imageField?: string,
): UiNode {
  const text = { kind: 'stack', direction: 'column', gap: 'xxs', children: cells };
  const cell =
    imageField === undefined
      ? text
      : {
          kind: 'stack',
          direction: 'row',
          align: 'center',
          gap: 's',
          children: [{ kind: 'image', source: imageField }, text],
        };
  return view(`${table.id}-responsive`, {}, [
    view(`${table.id}-wide`, { when: { base: false, md: true } }, [table]),
    view(`${table.id}-narrow`, { when: { base: true, md: false } }, [
      {
        ...table,
        id: `${table.id}-compact`,
        props: { ...table.props, columns: [{ id: 'summary', header, cell }] },
      },
    ]),
  ]);
}

/*** Describe one stacked text line of a narrow table row. */
function textLine(value: string, labels?: Readonly<Record<string, string>>, strong = false) {
  return {
    kind: 'text' as const,
    value,
    ...(labels === undefined ? {} : { labels }),
    ...(strong ? { weight: 'bold' as const } : { variant: 'caption' as const }),
  };
}

/*** Describe one stacked timestamp of a narrow table row. */
function timeLine(value: string) {
  return { kind: 'dateTime' as const, value, variant: 'caption' as const };
}

/*** Describe one stacked status badge of a narrow table row. */
function badgeLine(label: string, labels: Readonly<Record<string, string>>) {
  return { kind: 'badge' as const, label, labels, variant: 'soft' as const };
}

/*** Describe a platform cell through ZORA's value-keyed icon presentation. */
function providerIconCell(labels: Readonly<Record<string, string>>) {
  return { kind: 'icon' as const, value: 'provider', icons: PROVIDER_ICONS, labels };
}

/*** Draw one platform symbol; the name follows the bound provider. */
function providerSymbol(id: string): UiNode {
  return {
    id,
    type: 'Icon',
    props: { name: 'share-social-outline', provider: 'Ionicons', size: 28, color: 'primary' },
  };
}

/*** Lead an availability card with its symbol and state. */
function statusLine(id: string, icon: string, label: string, color: string): UiNode {
  return view(`${id}-state`, { direction: 'row', align: 'center', justify: 'space-between' }, [
    {
      id: `${id}-symbol`,
      type: 'Icon',
      props: { name: icon, provider: 'Ionicons', size: 28, color: 'primary' },
    },
    { id: `${id}-badge`, type: 'Badge', props: { children: label, color, variant: 'soft' } },
  ]);
}

/*** Create the released Navigator invocation for one canonical workspace path. */
function navigateTo(route: string): EventBinding {
  return {
    target: {
      capability: 'navigator.navigate',
      input: { route: { kind: 'literal', value: route } },
    },
  };
}

/*** Return through host history, falling back to the authored route when there is none. */
function navigateBack(
  componentId: string,
  fallbackRoute: string,
): ComponentDataBindingRegistry[string] {
  return {
    componentId,
    componentType: 'IconButton',
    events: {
      press: [
        {
          target: {
            capability: 'navigator.back',
            input: { fallback: { kind: 'literal', value: { route: fallbackRoute } } },
          },
        },
      ],
    },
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
      press: [navigateTo(route)],
    },
  };
}

/*** Create one portable state mutation invocation. */
function setState(
  path: string,
  value: BindingExpression,
  when?: EventBinding['when'],
): EventBinding {
  return {
    target: {
      capability: 'state.set',
      input: { path: literal(`${STATE_PREFIX}.${path}`), value },
    },
    ...(when === undefined ? {} : { when }),
  };
}

/*** Create one portable state deletion invocation. */
function deleteState(path: string, when?: EventBinding['when']): EventBinding {
  return {
    target: { capability: 'state.delete', input: { path: literal(`${STATE_PREFIX}.${path}`) } },
    ...(when === undefined ? {} : { when }),
  };
}

/*** Invoke one declared Projects operation and retain only the host's response in a named slot. */
function invoke(
  operationId: SocialOperationId,
  input: Record<string, BindingExpression | BindingValue>,
  options: {
    enrich?: BindingCollectionItemEnrichment;
    result?: string;
    when?: EventBinding['when'];
  } = {},
): EventBinding {
  return {
    target: {
      capability: apiCapability(operationId),
      input: literalInput(input),
      ...(options.enrich === undefined ? {} : { enrich: options.enrich }),
      result: options.result ?? `social-manager.${operationId}`,
    },
    ...(options.when === undefined ? {} : { when: options.when }),
  };
}

/*** Bind a Button to an ordered list of invocations. */
function pressBinding(
  componentId: string,
  componentType: string,
  invocations: readonly EventBinding[],
): ComponentDataBindingRegistry[string] {
  return { componentId, componentType, events: { press: [...invocations] } };
}

/*** Bind a text component's content to one expression. */
function textBinding(
  componentId: string,
  value: BindingExpression,
  componentType = 'Text',
  prop = 'text',
): ComponentDataBindingRegistry[string] {
  return { componentId, componentType, props: { [prop]: { value } } };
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
        setState(path, { capability: capability as Capability['id'], path: valuePath }),
      ],
    },
  };
}

/*** Select the released delegated-authorization scopes for the chosen provider. */
function requestedScopes(provider: BindingExpression): BindingExpression {
  return {
    kind: 'lookup',
    source: provider,
    cases: [
      {
        key: 'facebook-login',
        value: literal(['pages_show_list', 'pages_read_engagement', 'pages_manage_posts']),
      },
      {
        key: 'instagram-login',
        value: literal(['instagram_business_basic', 'instagram_business_content_publishing']),
      },
      { key: 'linkedin', value: literal(['w_member_social']) },
      { key: 'pinterest', value: literal(['boards:read', 'pins:write', 'pins:read']) },
    ],
    fallback: literal([]),
  };
}

/***
 * Start one provider-owned authorization. Completing it belongs to the provider and the trusted
 * host, so nothing here completes or confirms the connection.
 */
function startAuthorization(provider: BindingExpression): readonly EventBinding[] {
  return [
    deleteState('channels.notice'),
    invoke(
      'projects.social.connections.connect',
      { provider, requestedScopes: requestedScopes(provider) },
      { result: SLOTS.connect },
    ),
  ];
}

/*** Read one field of the latest authorization attempt returned by the host. */
function authorizationAttempt(path: 'attemptId' | 'authorizationUrl'): BindingExpression {
  return slotValue('projects.social.connections.connect', SLOTS.connect, path);
}

/*** Compose the only authorization URL the local fixture host issues for this attempt. */
function localFixtureUrl(provider: string): BindingExpression {
  return {
    kind: 'string',
    parts: [
      literal(`${LOCAL_FIXTURE_AUTHORIZATION_URL}${provider}/`),
      authorizationAttempt('attemptId'),
    ],
  };
}

/*** Report whether the host issued a local fixture attempt rather than a provider authorization. */
function isLocalFixtureAttempt(): BindingExpression {
  return hasRecords({
    kind: 'filter',
    source: {
      kind: 'array',
      items: CONNECTION_PROVIDER_OPTIONS.map(({ value }) => ({
        kind: 'object',
        fields: { url: localFixtureUrl(value) },
      })),
    },
    rules: [{ path: 'url', value: withFallback(authorizationAttempt('authorizationUrl'), '') }],
  });
}

/*** Report whether the latest local fixture attempt still waits for its in-app completion. */
function isLocalFixtureAttemptPending(): BindingExpression {
  const completed = hasRecords({
    kind: 'filter',
    source: {
      kind: 'array',
      items: [{ kind: 'object', fields: { attemptId: authorizationAttempt('attemptId') } }],
    },
    rules: [
      { path: 'attemptId', value: withFallback(stateValue('channels.completedAttemptId'), '') },
    ],
  });
  return {
    kind: 'lookup',
    source: completed,
    cases: [{ key: true, value: literal(false) }],
    fallback: isLocalFixtureAttempt(),
  };
}

/***
 * Complete a local fixture attempt through the trusted host. Each step runs only for the exact
 * fixture URL of its platform, so a provider authorization is never completed here.
 */
function completeLocalFixtureAuthorization(): readonly EventBinding[] {
  const completed: BindingCondition = {
    source: slotValue(
      'projects.social.connections.complete',
      SLOTS.complete,
      'connection.connectionId',
    ),
    operator: 'exists',
  };
  return [
    deleteState('channels.notice'),
    ...CONNECTION_PROVIDER_OPTIONS.map(({ value }) =>
      invoke(
        'projects.social.connections.complete',
        {
          attemptId: authorizationAttempt('attemptId'),
          payload: `local-fixture:${value}:authorized`,
        },
        {
          result: SLOTS.complete,
          when: {
            source: authorizationAttempt('authorizationUrl'),
            operator: 'eq',
            value: localFixtureUrl(value),
          },
        },
      ),
    ),
    setState('channels.completedAttemptId', authorizationAttempt('attemptId'), completed),
    setState('channels.notice', literal('Local test account connected.'), completed),
    invoke('projects.social.connections.list', {}, { result: SLOTS.connections, when: completed }),
  ];
}

/*** Name a connection's platform, marking accounts that are not provider-authorized. */
function connectionChoiceLabel(): BindingExpression {
  const name = providerLabel(itemValue('provider'));
  const marked = (mark: string): BindingExpression => ({
    kind: 'string',
    parts: [name, literal(` (${mark})`)],
  });
  return {
    kind: 'lookup',
    source: itemValue('authorizationProvenance'),
    cases: [
      { key: 'provider', value: name },
      { key: 'local-fixture', value: marked('local test') },
    ],
    fallback: marked('unknown origin'),
  };
}

/*** Count connected accounts separately by how the host recorded their authorization. */
function connectedAccountSummary(): BindingExpression {
  const count = (provenance: string): BindingExpression =>
    countOf({
      kind: 'filter',
      source: hostConnections(),
      rules: [
        { path: 'status', value: literal('connected') },
        { path: 'authorizationProvenance', value: literal(provenance) },
      ],
    });
  return {
    kind: 'string',
    parts: [
      literal('Connected provider accounts: '),
      count('provider'),
      literal(' · Local test accounts: '),
      count('local-fixture'),
      literal(' · Unknown origin: '),
      count('unknown'),
    ],
  };
}

function draftContentInput(): BindingExpression {
  const mediaIds: BindingExpression = {
    kind: 'array',
    items: [stateValue('draft.mediaId')],
  };
  return {
    kind: 'object',
    fields: {
      title: sessionValue('draft.title', ''),
      text: sessionValue('draft.text', ''),
      mediaIds,
      destinations: sessionValue('draft.selectedDestinations', []),
    },
  };
}

/*** Read the persisted destination records in their publication order. */
function selectedDestinations(): BindingExpression {
  return sessionValue('draft.selectedDestinations', []);
}

/*** Read the index of the repeated destination control. */
function repeatedIndex(): BindingExpression {
  return { capability: 'context.runtime.repeat.index' as Capability['id'] };
}

/*** Apply a released indexed operation without changing other destination records. */
function destinationAt(
  operation: 'edit' | 'remove' | 'select',
  index: BindingExpression,
  fields?: Record<string, BindingExpression>,
): BindingExpression {
  return {
    kind: 'arrayItem',
    source: selectedDestinations(),
    index,
    operation,
    ...(fields === undefined ? {} : { fields }),
  };
}

/*** Append one destination through Runtime's atomic state update. */
function appendDestination(value: BindingExpression, when?: BindingCondition): EventBinding {
  return {
    target: {
      capability: 'state.update',
      input: {
        path: literal(`${STATE_PREFIX}.draft.selectedDestinations`),
        update: { kind: 'object', fields: { kind: literal('append'), value } },
      },
    },
    ...(when === undefined ? {} : { when }),
  };
}

/*** Replace fields only on the destination currently open in the editor. */
function editActiveDestination(fields: Record<string, BindingExpression>): EventBinding {
  return setState(
    'draft.selectedDestinations',
    destinationAt('edit', stateValue('draft.selectedIndex'), fields),
    { source: stateValue('draft.selectedIndex'), operator: 'exists' },
  );
}

/*** Add a distinct host destination and make its new index the editor selection. */
function addDestination(
  connectionId: BindingExpression,
  targetId: BindingExpression,
  when: BindingCondition,
): readonly EventBinding[] {
  return [
    setState('draft.selectedIndex', countOf(selectedDestinations()), when),
    setState('draft.connectionId', connectionId, when),
    setState('draft.targetId', targetId, when),
    deleteState('draft.savedSignature', when),
    appendDestination(
      {
        kind: 'object',
        fields: {
          connectionId,
          targetId,
          text: sessionValue('draft.text', ''),
          mediaIds: { kind: 'array', items: [stateValue('draft.mediaId')] },
        },
      },
      when,
    ),
    ...autosaveDraft(),
  ];
}

/*** Select the indexed saved destination without changing any other destination. */
function selectDestination(): readonly EventBinding[] {
  const mediaId = itemValue('mediaIds.0');
  const mediaUrl = slotValue('projects.social.media.content', SLOTS.selectedMediaContent, 'url');
  return afterDraftSaved([
    setState('draft.selectedIndex', repeatedIndex()),
    setState('draft.connectionId', itemValue('connectionId')),
    setState('draft.targetId', itemValue('targetId')),
    setState('draft.text', itemValue('text')),
    deleteState('draft.mediaId'),
    setState('draft.mediaId', mediaId, { source: mediaId, operator: 'exists' }),
    deleteState('content.selected-media'),
    setState('draft.savedSignature', composerSignature()),
    invoke(
      'projects.social.media.content',
      { mediaId },
      {
        result: SLOTS.selectedMediaContent,
        when: { source: mediaId, operator: 'exists' },
      },
    ),
    setState('content.selected-media', mediaUrl, whenAll({ mediaId, mediaUrl })),
  ]);
}

/*** Remove one indexed destination and open the first survivor, if any. */
function removeDestination(): readonly EventBinding[] {
  const first = (path: string) => stateValue(`draft.selectedDestinations.0.${path}`);
  const hasFirst: BindingCondition = { source: first('connectionId'), operator: 'exists' };
  const noFirst: BindingCondition = { source: first('connectionId'), operator: 'notExists' };
  return [
    ...afterDraftSaved([
      setState('draft.selectedDestinations', destinationAt('remove', repeatedIndex())),
      deleteState('draft.savedSignature'),
      setState('draft.selectedIndex', literal(0), hasFirst),
      deleteState('draft.selectedIndex', noFirst),
      setState('draft.connectionId', first('connectionId'), hasFirst),
      deleteState('draft.connectionId', noFirst),
      setState('draft.targetId', first('targetId'), hasFirst),
      deleteState('draft.targetId', noFirst),
      setState('draft.text', first('text'), hasFirst),
      deleteState('draft.mediaId'),
      setState('draft.mediaId', first('mediaIds.0'), {
        source: first('mediaIds.0'),
        operator: 'exists',
      }),
      deleteState('content.selected-media'),
    ]),
    ...autosaveDraft(),
  ];
}

/*** Keep one record only while every named value exists and every expected value matches exactly. */
function matchingRecords(
  values: Record<string, BindingExpression>,
  expected: Record<string, BindingExpression> = {},
): BindingExpression {
  return {
    kind: 'transform',
    value: {
      kind: 'filter',
      source: { kind: 'array', items: [{ kind: 'object', fields: values }] },
      rules: Object.entries(expected).map(([path, value]) => ({ path, value })),
      existence: Object.keys(values).map((path) => ({ operator: 'exists' as const, path })),
    },
    transforms: ['length'],
  };
}

/*** Require all named values and expected matches before an invocation runs. */
function whenAll(
  values: Record<string, BindingExpression>,
  expected: Record<string, BindingExpression> = {},
): BindingCondition {
  return { source: matchingRecords(values, expected), operator: 'neq', value: literal(0) };
}

/*** Choose between two presentations from the same requirements that guard an invocation. */
function matched(
  records: BindingExpression,
  yes: BindingExpression,
  no: BindingExpression,
): BindingExpression {
  return { kind: 'lookup', source: records, cases: [{ key: 1, value: yes }], fallback: no };
}

/*** Report whether a session value currently holds a non-empty string. */
function hasValue(path: string): BindingExpression {
  return hasText(withFallback(stateValue(path), ''));
}

/*** Serialize persisted draft fields; a channel counts only together with its destination. */
function draftSignature(fields: {
  connectionId: BindingExpression;
  mediaId: BindingExpression;
  targetId: BindingExpression;
  text: BindingExpression;
  title: BindingExpression;
}): BindingExpression {
  const destination: BindingExpression = {
    kind: 'string',
    parts: [fields.connectionId, literal('@'), fields.targetId],
  };
  return {
    kind: 'string',
    parts: [fields.title, fields.text, fields.mediaId, destination].flatMap((part) => [
      withFallback(part, ''),
      literal(SIGNATURE_SEPARATOR),
    ]),
  };
}

/*** Serialize the editable composer content so unsaved changes are detected from any screen. */
function composerSignature(): BindingExpression {
  return {
    kind: 'string',
    parts: [
      draftSignature({
        title: stateValue('draft.title'),
        text: stateValue('draft.text'),
        mediaId: stateValue('draft.mediaId'),
        connectionId: stateValue('draft.connectionId'),
        targetId: stateValue('draft.targetId'),
      }),
      countOf(sessionValue('draft.selectedDestinations', [])),
    ],
  };
}

/*** Read the draft identity of the current editor, empty before its first save. */
function currentDraftId(): BindingExpression {
  return withFallback(stateValue('draft.id'), '');
}

/*** Identify the saved revision a host preview or publication response belongs to. */
function revisionKey(): BindingExpression {
  return {
    kind: 'string',
    parts: [
      stateValue('draft.id'),
      literal('@'),
      stateValue('draft.revision'),
      literal('@'),
      stateValue('draft.selectedIndex'),
    ],
  };
}

/*** Name the values proving that the composer equals its last authoritative saved revision. */
function savedRequirements(): {
  values: Record<string, BindingExpression>;
  expected: Record<string, BindingExpression>;
} {
  return {
    values: {
      draftId: stateValue('draft.id'),
      revision: stateValue('draft.revision'),
      signature: composerSignature(),
    },
    expected: { signature: stateValue('draft.savedSignature') },
  };
}

/*** Name the user choices needed before preview, publication, or scheduling; saving is awaited. */
function requestPrerequisites(mode?: 'later' | 'now'): {
  values: Record<string, BindingExpression>;
  expected: Record<string, BindingExpression>;
} {
  return {
    values: {
      connectionId: stateValue('draft.connectionId'),
      targetId: stateValue('draft.targetId'),
      destinationIndex: stateValue('draft.selectedIndex'),
      ...(mode === undefined ? {} : { mode: sessionValue('publish.mode', 'later') }),
      ...(mode === 'later' ? localSchedule() : {}),
    },
    expected: mode === undefined ? {} : { mode: literal(mode) },
  };
}

/*** Require the user choices and an unchanged authoritative saved revision before dispatch. */
function requestRequirements(mode?: 'later' | 'now'): {
  values: Record<string, BindingExpression>;
  expected: Record<string, BindingExpression>;
} {
  const saved = savedRequirements();
  const prerequisites = requestPrerequisites(mode);
  return {
    values: { ...saved.values, ...prerequisites.values },
    expected: { ...saved.expected, ...prerequisites.expected },
  };
}

/*** Show a retained host response only while it still describes the unchanged saved revision. */
function currentResponse(
  keyPath: string,
  yes: BindingExpression,
  no: BindingExpression,
): BindingExpression {
  const saved = savedRequirements();
  return matched(
    matchingRecords(
      { ...saved.values, key: revisionKey() },
      { ...saved.expected, key: stateValue(keyPath) },
    ),
    yes,
    no,
  );
}

/*** Explain the first missing requirement of the selected composer action. */
function composerRequirementHint(): BindingExpression {
  const destination = matchingRecords({
    connectionId: stateValue('draft.connectionId'),
    targetId: stateValue('draft.targetId'),
  });
  const schedule: BindingExpression = {
    kind: 'lookup',
    source: sessionValue('publish.mode', 'later'),
    cases: [
      {
        key: 'later',
        value: matched(
          matchingRecords(localSchedule()),
          literal(''),
          literal('Choose a date and time to schedule.'),
        ),
      },
    ],
    fallback: literal(''),
  };
  return matched(
    destination,
    schedule,
    literal('Choose a channel and destination to preview or publish.'),
  );
}

/*** Name the publication phase from the host's run status and exact approval decision. */
function publicationPhase(): BindingExpression {
  const phases = (keys: Readonly<Record<string, string>>) =>
    Object.entries(keys).map(([key, phase]) => ({ key, value: literal(phase) }));
  const approval = (fallback: string, extra: Readonly<Record<string, string>> = {}) => ({
    kind: 'lookup' as const,
    source: withFallback(stateValue('publication.approval'), ''),
    cases: phases({
      approved: 'approved',
      cancelled: 'cancelled',
      expired: 'expired',
      rejected: 'rejected',
      ...extra,
    }),
    fallback: literal(fallback),
  });
  return {
    kind: 'lookup',
    source: withFallback(stateValue('publication.status'), ''),
    cases: [
      // Flow ends a rejected run as failed; the decision keeps the two apart.
      {
        key: 'failed',
        value: {
          kind: 'lookup',
          source: withFallback(stateValue('publication.approval'), ''),
          cases: phases({ expired: 'expired', rejected: 'rejected' }),
          fallback: literal('failed'),
        },
      },
      ...phases({
        cancelled: 'cancelled',
        running: 'publishing',
        succeeded: 'succeeded',
        timed_out: 'timed_out',
      }),
      { key: 'waiting_for_approval', value: approval('awaiting') },
      { key: 'pending', value: approval('accepted', { pending: 'awaiting' }) },
    ],
    fallback: literal('accepted'),
  };
}

/*** Show whether the accepted request of the unchanged revision is in one of the named phases. */
function publicationPhaseIs(...phases: readonly string[]): BindingExpression {
  return currentResponse(
    'publication.key',
    {
      kind: 'lookup',
      source: publicationPhase(),
      cases: phases.map((phase) => ({ key: phase, value: literal(true) })),
      fallback: literal(false),
    },
    literal(false),
  );
}

/*** Show whether the unchanged revision has a run that can still publish it. */
function publicationOutstanding(): BindingExpression {
  return publicationPhaseIs('accepted', 'approved', 'awaiting', 'publishing');
}

/*** Describe pending, failed, and accepted requests without claiming an unconfirmed publication. */
function composerFeedback(): BindingExpression {
  const status = valueLabel(
    publicationPhase(),
    {
      approved: 'Approved. Not published yet.',
      awaiting: 'Awaiting approval. Not published yet.',
      cancelled: 'Publication cancelled.',
      expired: 'Approval expired. Not published.',
      failed: 'Publication failed. Nothing was published.',
      publishing: 'Publishing. Not confirmed yet.',
      rejected: 'Approval rejected. Not published.',
      succeeded: 'Published.',
      timed_out: 'Publication timed out. It is not confirmed as published.',
    },
    'Request accepted. Not published yet.',
  );
  const response = currentResponse('publication.key', status, literal(''));
  return draftOperationState(
    {
      loading: literal(''),
      error: literal(
        'Your changes could not be saved, so nothing was sent. They are kept here; edit again to retry.',
      ),
    },
    {
      kind: 'lookup',
      source: eventOperationValue('status'),
      cases: [
        { key: 'loading', value: literal('Working…') },
        { key: 'error', value: operationFailureMessage() },
      ],
      fallback: response,
    },
  );
}

/*** Choose a presentation while the latest reported operation is a draft write. */
function draftOperationState(
  states: { error: BindingExpression; loading: BindingExpression },
  fallback: BindingExpression,
): BindingExpression {
  return {
    kind: 'lookup',
    source: {
      kind: 'string',
      parts: [eventOperationValue('capability'), literal(' '), eventOperationValue('status')],
    },
    cases: DRAFT_WRITES.flatMap((operationId) => [
      { key: `${apiCapability(operationId)} loading`, value: states.loading },
      { key: `${apiCapability(operationId)} error`, value: states.error },
    ]),
    fallback,
  };
}

/*** Report whether the composer draft is new, saving, saved, unsaved, or failed to save. */
function composerDraftStatus(): BindingExpression {
  const saved = savedRequirements();
  const unsaved = literal('Draft · Unsaved changes');
  const unsavedNew: BindingExpression = {
    kind: 'lookup',
    source: composerSignature(),
    cases: [{ key: EMPTY_SIGNATURE, value: literal('New draft') }],
    fallback: unsaved,
  };
  const publication = valueLabel(
    publicationPhase(),
    {
      approved: 'Approved',
      awaiting: 'Awaiting approval',
      cancelled: 'Cancelled',
      expired: 'Approval expired',
      failed: 'Failed',
      publishing: 'Publishing',
      rejected: 'Rejected',
      succeeded: 'Published',
      timed_out: 'Timed out',
    },
    'Requested',
  );
  const settled = matched(
    matchingRecords(saved.values, saved.expected),
    currentResponse('publication.key', publication, literal('Draft · Saved')),
    matched(matchingRecords({ draftId: stateValue('draft.id') }), unsaved, unsavedNew),
  );
  return draftOperationState(
    { loading: literal('Draft · Saving…'), error: literal('Draft · Save failed') },
    settled,
  );
}

/*** Read the released Runtime lifecycle of the latest component-triggered operation. */
function eventOperationValue(
  path: 'capability' | 'errorCode' | 'errorMessage' | 'nodeId' | 'status',
): BindingExpression {
  return withFallback({ capability: 'runtime.eventOperation' as Capability['id'], path }, '');
}

/*** Clear every editor value so only a deliberate new post starts from a blank composer. */
function resetComposer(): readonly EventBinding[] {
  return [
    deleteState('content.selectedRowId'),
    deleteState('content.selection'),
    deleteState('calendar.editorRunId'),
    deleteState('queue.selectedPublicationId'),
    setState('content.editorMode', literal('new')),
    deleteState('draft.id'),
    deleteState('draft.revision'),
    deleteState('draft.savedSignature'),
    setState('draft.title', literal('')),
    setState('draft.text', literal('')),
    deleteState('draft.mediaId'),
    deleteState('draft.connectionId'),
    deleteState('draft.targetId'),
    deleteState('draft.browseConnectionId'),
    deleteState('draft.selectedDestinations'),
    deleteState('draft.selectedIndex'),
    deleteState('draft.activeDestination'),
    deleteState('draft.destinations'),
    deleteState('content.selected-media'),
    deleteState('schedule.date'),
    deleteState('schedule.time'),
    deleteState('publish.mode'),
    deleteState('preview.key'),
    deleteState('publication.key'),
  ];
}

/*** Close a successfully completed Content editor without discarding its saved draft state. */
function closeContentEditor(when: BindingCondition): readonly EventBinding[] {
  return [
    deleteState('content.selectedRowId', when),
    deleteState('content.selection', when),
    setState('content.editorMode', literal('new'), when),
    setState('content.activePane', literal('master'), when),
  ];
}

/*** Load the publishing destinations of one channel into session state that survives navigation. */
function loadDestinations(
  connectionId: BindingExpression,
  when?: BindingCondition,
): readonly EventBinding[] {
  const loaded = slotValue('projects.social.connections.destinations.list', SLOTS.destinations);
  return [
    deleteState('draft.destinations', when),
    invoke(
      'projects.social.connections.destinations.list',
      { connectionId, operation: 'publish' },
      { result: SLOTS.destinations, ...(when === undefined ? {} : { when }) },
    ),
    setState('draft.destinations', loaded, whenAll({ loaded })),
  ];
}

/***
 * Store one successful write. A member whose write was skipped still reaches these steps while its
 * result slot keeps an earlier response, so each slot acknowledges its own stored response. The
 * first step admits only an unstored response of the current editor and the last one closes it.
 */
function commitDraftWrite(
  operationId: (typeof DRAFT_WRITES)[number],
  slot: string,
): readonly EventBinding[] {
  const read = (path: string) => slotValue(operationId, slot, path);
  const id = read('id');
  const creates = operationId === 'projects.social.drafts.create';
  const committedKey = creates ? 'draft.createdKey' : 'draft.updatedKey';
  const key: BindingExpression = { kind: 'string', parts: [id, literal('@'), read('revision')] };
  const fresh = matched(
    matchingRecords({ key }, { key: stateValue(committedKey) }),
    literal(false),
    literal(true),
  );
  const owned = whenAll(
    { fresh, id, currentId: currentDraftId() },
    { fresh: literal(true), currentId: creates ? literal('') : id },
  );
  const when: BindingCondition = {
    source: stateValue('draft.commit'),
    operator: 'eq',
    value: literal(true),
  };
  const signature: BindingExpression = {
    kind: 'string',
    parts: [
      draftSignature({
        title: read('content.title'),
        text: read('content.text'),
        mediaId: read('content.mediaIds.0'),
        connectionId: stateValue('draft.connectionId'),
        targetId: stateValue('draft.targetId'),
      }),
      countOf(read('content.destinations')),
    ],
  };
  const selectionInResponse: BindingExpression = {
    kind: 'lookup',
    source: countOf(selectedDestinations()),
    cases: [{ key: 0, value: literal(true) }],
    fallback: hasRecords({
      kind: 'filter',
      source: read('content.destinations'),
      rules: [
        { path: 'connectionId', value: stateValue('draft.connectionId') },
        { path: 'targetId', value: stateValue('draft.targetId') },
      ],
    }),
  };
  return [
    setState('draft.commit', literal(true), owned),
    setState(
      'draft.savedSignature',
      signature,
      whenAll(
        { committed: stateValue('draft.commit'), selected: selectionInResponse },
        { committed: literal(true), selected: literal(true) },
      ),
    ),
    setState('draft.revision', read('revision'), when),
    ...(creates
      ? [setState('content.editorMode', literal('draft'), when), setState('draft.id', id, when)]
      : []),
    setState(committedKey, key, when),
    deleteState('draft.commit', when),
  ];
}

/*** Create only for an editor without a draft that holds content, after any required value. */
function createNeeded(requires: readonly BindingExpression[]): BindingCondition {
  const content: BindingExpression = {
    kind: 'lookup',
    source: currentDraftId(),
    cases: [{ key: '', value: composerSignature() }],
    fallback: literal(EMPTY_SIGNATURE),
  };
  const source: BindingExpression =
    requires.length === 0
      ? content
      : {
          kind: 'lookup',
          source: withFallback({ kind: 'string', parts: [...requires, literal('')] }, ''),
          cases: [{ key: '', value: literal(EMPTY_SIGNATURE) }],
          fallback: content,
        };
  return { source, operator: 'neq', value: literal(EMPTY_SIGNATURE) };
}

/***
 * Update only a changed, existing draft. Both sides are missing without a draft or a required
 * value, which makes them equal and skips the write.
 */
function updateNeeded(requires: readonly BindingExpression[]): BindingCondition {
  const versioned = (signature: BindingExpression): BindingExpression => ({
    kind: 'string',
    parts: [...requires, stateValue('draft.id'), signature],
  });
  return {
    source: versioned(composerSignature()),
    operator: 'neq',
    value: versioned(stateValue('draft.savedSignature')),
  };
}

/***
 * Persist the composer after an edit. Both writes join the one editor sequence, so pending edits
 * coalesce, writes never overlap, and inputs resolve against the last stored revision. The update
 * stays last: it may replace a newer pending member, so it must persist the whole current editor.
 */
function autosaveDraft(requires: readonly BindingExpression[] = []): readonly EventBinding[] {
  const schedule = (delayMs: number) => ({
    kind: 'debounce' as const,
    delayMs,
    sequence: literal(EDITOR_SEQUENCE),
  });
  return [
    {
      target: {
        capability: apiCapability('projects.social.drafts.create'),
        input: literalInput({ body: draftContentInput() }),
        result: SLOTS.draftCreated,
        schedule: schedule(AUTOSAVE_DELAY_MS),
      },
      when: createNeeded(requires),
    },
    ...commitDraftWrite('projects.social.drafts.create', SLOTS.draftCreated),
    {
      target: {
        capability: apiCapability('projects.social.drafts.update'),
        input: literalInput({
          draftId: stateValue('draft.id'),
          body: {
            kind: 'object',
            fields: {
              expectedRevision: stateValue('draft.revision'),
              content: draftContentInput(),
            },
          },
        }),
        result: SLOTS.draftUpdated,
        schedule: schedule(1),
      },
      when: updateNeeded(requires),
    },
    ...commitDraftWrite('projects.social.drafts.update', SLOTS.draftUpdated),
    refreshSavedContent(requires),
  ];
}

/***
 * Re-read the Content list once the writes of this edit succeeded; a failed or replaced write ends
 * the event before it. The read runs in its own sequence, so it neither rejects nor is rejected by
 * a concurrent operation such as the next keystroke, and the previous rows stay until it answers.
 */
function refreshSavedContent(requires: readonly BindingExpression[]): EventBinding {
  const values = Object.fromEntries(
    [stateValue('draft.id'), ...requires].map((value, index) => [`value${String(index)}`, value]),
  );
  return {
    target: {
      capability: apiCapability('projects.social.content.list'),
      input: literalInput({}),
      enrich: contentListEnrichment(),
      result: SLOTS.content,
      schedule: { kind: 'debounce', delayMs: 1, sequence: literal(CONTENT_REFRESH_SEQUENCE) },
    },
    when: whenAll(values),
  };
}

/*** Run actions only after pending draft writes succeeded; a failed write blocks them visibly. */
function afterDraftSaved(bindings: readonly EventBinding[]): readonly EventBinding[] {
  return bindings.map((binding) => ({
    ...binding,
    target: { ...binding.target, awaitSequence: literal(EDITOR_SEQUENCE) },
  }));
}

/*** Append autosave to the authored edit actions of one component event. */
function withAutosave(
  binding: ComponentDataBindingRegistry[string],
): ComponentDataBindingRegistry[string] {
  return {
    ...binding,
    events: Object.fromEntries(
      Object.entries(binding.events ?? {}).map(([eventName, actions]) => [
        eventName,
        [...actions, ...autosaveDraft()],
      ]),
    ),
  };
}

/*** Offer deletion only for an opened draft that the host already stores. */
function draftDeletable(): BindingExpression {
  return matched(
    matchingRecords(
      { mode: sessionValue('content.editorMode', 'new'), id: stateValue('draft.id') },
      { mode: literal('draft') },
    ),
    literal(true),
    literal(false),
  );
}

/*** Report whether the shown draft is waiting for the user to confirm its deletion. */
function draftDeletionConfirming(yes: boolean): BindingExpression {
  return matched(
    matchingRecords({ id: stateValue('draft.id') }, { id: stateValue('draft.deleteRequestId') }),
    literal(yes),
    literal(!yes),
  );
}

/***
 * Delete the confirmed draft after its pending saves. Only the host's empty success answer clears
 * the editor and re-reads the projections; any refusal leaves the draft and selection unchanged.
 * Publications are never cancelled here: the host refuses a draft that still has an active one.
 */
function deleteConfirmedDraft(): readonly EventBinding[] {
  const requested = stateValue('draft.deleteRequestId');
  const stillShown = whenAll({ id: stateValue('draft.id') }, { id: stateValue('draft.deletedId') });
  const deleted: BindingCondition = { source: stateValue('draft.deletedId'), operator: 'exists' };
  return [
    deleteState('draft.deletedId'),
    {
      target: {
        capability: apiCapability('projects.social.drafts.delete'),
        input: literalInput({ draftId: requested }),
        result: SLOTS.draftDeleted,
        awaitSequence: literal(EDITOR_SEQUENCE),
      },
      when: whenAll({ id: stateValue('draft.id') }, { id: requested }),
    },
    setState('draft.deletedId', requested, {
      source: slotValue('projects.social.drafts.delete', SLOTS.draftDeleted),
      operator: 'eq',
      value: literal(null),
    }),
    ...clearDeletedDraft(stillShown),
    ...refreshContent(deleted),
  ];
}

/***
 * Empty the editor that still shows the deleted draft. Every guard reads the draft identity, so
 * that identity is removed last.
 */
function clearDeletedDraft(when: BindingCondition): readonly EventBinding[] {
  return [
    setState('content.editorMode', literal('new'), when),
    setState('content.activePane', literal('master'), when),
    deleteState('content.selectedRowId', when),
    deleteState('content.selection', when),
    setState('draft.title', literal(''), when),
    setState('draft.text', literal(''), when),
    ...[
      'draft.revision',
      'draft.savedSignature',
      'draft.mediaId',
      'draft.connectionId',
      'draft.targetId',
      'draft.browseConnectionId',
      'draft.selectedDestinations',
      'draft.selectedIndex',
      'draft.activeDestination',
      'draft.destinations',
      'draft.deleteRequestId',
      'content.selected-media',
      'schedule.date',
      'schedule.time',
      'publish.mode',
      'preview.key',
      'publication.key',
      'draft.id',
    ].map((path) => deleteState(path, when)),
  ];
}

/*** Explain a failed deletion, naming a reason only for a conflict code the operation declares. */
function draftDeletionFeedback(): BindingExpression {
  const refusal: BindingExpression = {
    kind: 'lookup',
    source: eventOperationValue('errorCode'),
    cases: [
      {
        key: 'draft_has_active_publication',
        value: literal('The draft was not deleted because it has an active publication.'),
      },
      {
        key: 'draft_busy',
        value: literal('The draft was not deleted because another deletion is in progress.'),
      },
    ],
    fallback: literal('The draft was not deleted. It is unchanged.'),
  };
  return {
    kind: 'lookup',
    source: {
      kind: 'string',
      parts: [eventOperationValue('capability'), literal(' '), eventOperationValue('status')],
    },
    cases: [{ key: `${apiCapability('projects.social.drafts.delete')} error`, value: refusal }],
    fallback: literal(''),
  };
}

/*** Identify the exact saved draft revision selected for preview, publication, and scheduling. */
function savedDraftSelection(): Record<string, BindingExpression | BindingValue> {
  return {
    draftId: stateValue('draft.id'),
    revision: stateValue('draft.revision'),
    destinationIndex: stateValue('draft.selectedIndex'),
  };
}

/*** Re-read the publication projections after a host mutation so every bound region shows durable truth. */
function refreshPublications(when?: BindingCondition): readonly EventBinding[] {
  const guard = when === undefined ? {} : { when };
  return [
    { target: calendarListInvocation(), ...guard },
    invoke(
      'projects.social.publications.scheduled.list',
      {},
      { result: SLOTS.scheduled, ...guard },
    ),
    invoke('projects.social.publications.history.list', {}, { result: SLOTS.history, ...guard }),
    invoke('projects.social.publications.receipts.list', {}, { result: SLOTS.receipts, ...guard }),
  ];
}

/*** Re-read the connected provider accounts after authorization completes. */
function refreshConnections(): readonly EventBinding[] {
  return [invoke('projects.social.connections.list', {}, { result: SLOTS.connections })];
}

/*** Read the selected host connection identity without substituting an invented account. */
function selectedChannelConnectionId(): BindingExpression {
  return sessionValue('channels.connectionId', '');
}

/*** Read the selected host destination identity required by the destructive disconnect operation. */
function selectedChannelTargetId(): BindingExpression {
  return sessionValue('channels.targetId', '');
}

/*** Read the caller's host connections, the only authority on connection status. */
function hostConnections(): BindingExpression {
  return slotValue('projects.social.connections.list', SLOTS.connections);
}

/*** Keep the host connections matching one field; missing while the host list is unavailable. */
function connectionsWhere(path: string, value: BindingExpression): BindingExpression {
  return { kind: 'filter', source: hostConnections(), rules: [{ path, value }] };
}

/*** Count the records of one collection; missing while the collection is unavailable. */
function countOf(source: BindingExpression): BindingExpression {
  return { kind: 'transform', value: source, transforms: ['length'] };
}

/*** Report whether a collection holds records, treating an unavailable one as empty. */
function hasRecords(source: BindingExpression): BindingExpression {
  return {
    kind: 'lookup',
    source: withFallback(countOf(source), 0),
    cases: [{ key: 0, value: literal(false) }],
    fallback: literal(true),
  };
}

/*** Report whether the host connection list has arrived, so absence can be stated truthfully. */
function connectionsKnown(): BindingExpression {
  return {
    kind: 'lookup',
    source: withFallback(countOf(hostConnections()), -1),
    cases: [{ key: -1, value: literal(false) }],
    fallback: literal(true),
  };
}

/*** List only the platforms for which the host holds no connection record. */
function unconnectedProviderRows(): BindingExpression {
  return {
    kind: 'filter',
    source: {
      kind: 'array',
      items: CONNECTION_PROVIDER_OPTIONS.map(({ value, label }) => ({
        kind: 'object',
        fields: {
          providerId: literal(value),
          provider: literal(label),
          status: literal('Not connected'),
          actionLabel: literal('Connect'),
          // An unavailable list must not be presented as "not connected".
          records: withFallback(countOf(connectionsWhere('provider', literal(value))), -1),
        },
      })),
    },
    rules: [{ path: 'records', value: literal(0) }],
  };
}

/*** Read the selected account from the current host list, so a removed one is no longer selected. */
function selectedConnection(): BindingExpression {
  return connectionsWhere('connectionId', selectedChannelConnectionId());
}

/*** Compose the connection choice, authorization handoff, and feedback shared by both screens. */
function connectionControls(prefix: string, connectId: string): readonly UiNode[] {
  return [
    {
      id: `${prefix}-provider`,
      type: 'Select',
      props: {
        label: 'Platform to connect',
        value: 'instagram-login',
        options: CONNECTION_PROVIDER_OPTIONS,
      },
    },
    view(`${prefix}-connection-actions`, { direction: 'row', wrap: true, gap: 's' }, [
      action(connectId, 'Connect account', { color: 'primary' }),
      action(`${prefix}-check-status`, 'Check status', { variant: 'ghost' }),
    ]),
    view(`${prefix}-authorization`, { gap: 'xs', when: false }, [
      copy(
        `${prefix}-authorization-copy`,
        'Authorization is not complete yet. Continue with your provider, then select Check status.',
      ),
      {
        id: `${prefix}-authorization-link`,
        type: 'Link',
        props: { children: 'Continue to provider authorization', href: '', target: '_blank' },
      },
    ]),
    view(`${prefix}-test-account`, { gap: 'xs', when: false }, [
      copy(
        `${prefix}-test-account-copy`,
        'This host is a local test setup. No platform is contacted and no real account is used.',
      ),
      action(`${prefix}-add-test-account`, 'Add local test account'),
    ]),
    view(`${prefix}-feedback`, { when: false }, [
      copy(`${prefix}-feedback-text`, '', 'bodySmall', { accessibilityLiveRegion: 'polite' }),
    ]),
    copy(
      `${prefix}-connections-status`,
      'Account status is unavailable. Select Check status to try again.',
      'bodySmall',
    ),
  ];
}

/*** Describe the current connection operation, or the confirmed outcome of the previous one. */
function connectionFeedback(): BindingExpression {
  const notice = withFallback(stateValue('channels.notice'), '');
  return {
    kind: 'lookup',
    source: eventOperationValue('status'),
    cases: [
      { key: 'loading', value: literal('Working…') },
      { key: 'error', value: eventOperationValue('errorMessage') },
    ],
    fallback: notice,
  };
}

/*** Keep one choice or entry in the active session and show it in its control. */
function sessionInput(
  componentId: string,
  componentType: 'Select' | 'TextInput',
  path: string,
  fallback: string,
): ComponentDataBindingRegistry[string] {
  const [eventName, capability] =
    componentType === 'Select'
      ? (['valueChange', 'select.valueChange'] as const)
      : (['changeText', 'textInput.changeText'] as const);
  return {
    ...setSessionValue(
      componentId,
      componentType,
      eventName,
      capability,
      'payload.value',
      path,
      fallback,
    ),
    props: { value: { value: sessionValue(path, fallback) } },
  };
}

/*** Bind the shared connection controls of one screen to published host operations. */
function connectionControlBindings(
  prefix: string,
  connectId: string,
  providerPath: string,
): ComponentDataBindingRegistry {
  const authorizationUrl = withFallback(
    slotValue('projects.social.connections.connect', SLOTS.connect, 'authorizationUrl'),
    '',
  );
  const feedback = connectionFeedback();
  return {
    [`${prefix}-provider`]: sessionInput(
      `${prefix}-provider`,
      'Select',
      providerPath,
      'instagram-login',
    ),
    [connectId]: pressBinding(
      connectId,
      'Button',
      startAuthorization(sessionValue(providerPath, 'instagram-login')),
    ),
    [`${prefix}-check-status`]: pressBinding(`${prefix}-check-status`, 'Button', [
      deleteState('channels.notice'),
      ...refreshConnections(),
    ]),
    [`${prefix}-authorization`]: visibleWhen(`${prefix}-authorization`, {
      kind: 'lookup',
      source: isLocalFixtureAttempt(),
      cases: [{ key: true, value: literal(false) }],
      fallback: hasText(authorizationUrl),
    }),
    [`${prefix}-test-account`]: visibleWhen(
      `${prefix}-test-account`,
      isLocalFixtureAttemptPending(),
    ),
    [`${prefix}-add-test-account`]: pressBinding(
      `${prefix}-add-test-account`,
      'Button',
      completeLocalFixtureAuthorization(),
    ),
    [`${prefix}-authorization-link`]: textBinding(
      `${prefix}-authorization-link`,
      authorizationUrl,
      'Link',
      'href',
    ),
    [`${prefix}-feedback`]: visibleWhen(`${prefix}-feedback`, hasText(feedback)),
    [`${prefix}-feedback-text`]: textBinding(`${prefix}-feedback-text`, feedback),
    [`${prefix}-connections-status`]: {
      componentId: `${prefix}-connections-status`,
      componentType: 'Text',
      props: {
        text: {
          value: connectedAccountSummary(),
          loading: { state: 'loading', value: literal('Loading accounts…') },
          error: {
            state: 'error',
            value: literal('Accounts could not be loaded. Select Check status to try again.'),
          },
        },
      },
    },
  };
}

/*** Select a host-owned connection, then read its health and publishing destinations. */
function selectChannelBindings(connectionId: BindingExpression): readonly EventBinding[] {
  const targetId = slotValue(
    'projects.social.connections.destinations.list',
    SLOTS.destinations,
    '0.target.targetId',
  );
  return [
    deleteState('channels.notice'),
    setState('channels.connectionId', connectionId),
    deleteState('channels.targetId'),
    invoke('projects.social.connections.health', { connectionId }, { result: SLOTS.health }),
    // Read last, so that a failed destination read stays the reported operation.
    invoke(
      'projects.social.connections.destinations.list',
      { connectionId, operation: 'publish' },
      { result: SLOTS.destinations },
    ),
    setState('channels.targetId', targetId, { source: targetId, operator: 'exists' }),
  ];
}

/*** Restrict a host operation to a real selected connection rather than an authored fallback. */
function selectedChannelWhen(): NonNullable<EventBinding['when']> {
  return { source: selectedChannelConnectionId(), operator: 'neq', value: literal('') };
}

/*** Restrict disconnection to a destination returned by the selected host connection. */
function selectedChannelTargetWhen(): NonNullable<EventBinding['when']> {
  return { source: selectedChannelTargetId(), operator: 'neq', value: literal('') };
}

/*** Refresh the selected connection and report only what the host confirmed. */
function refreshSelectedChannel(): readonly EventBinding[] {
  const read = (path: string): BindingExpression =>
    slotValue('projects.social.connections.refresh', SLOTS.refresh, path);
  const responded: BindingCondition = {
    source: slotValue('projects.social.connections.refresh', SLOTS.refresh),
    operator: 'exists',
  };
  const connectionId = selectedChannelConnectionId();
  return [
    deleteState('channels.notice'),
    invoke(
      'projects.social.connections.refresh',
      { connectionId },
      { result: SLOTS.refresh, when: selectedChannelWhen() },
    ),
    setState('channels.notice', literal('Connection refreshed.'), {
      source: read('connection.connectionId'),
      operator: 'exists',
    }),
    setState('channels.notice', literal('The provider requires you to reconnect this account.'), {
      source: read('status'),
      operator: 'eq',
      value: literal('reconnect-required'),
    }),
    invoke(
      'projects.social.connections.health',
      { connectionId },
      { result: SLOTS.health, when: responded },
    ),
    invoke('projects.social.connections.list', {}, { result: SLOTS.connections, when: responded }),
  ];
}

/*** Disconnect the selected destination, keeping the selection until revocation is confirmed. */
function disconnectSelectedChannel(): readonly EventBinding[] {
  const status = slotValue('projects.social.connections.disconnect', SLOTS.disconnect, 'status');
  const outcomeIs = (outcome: string): BindingCondition => ({
    source: status,
    operator: 'eq',
    value: literal(outcome),
  });
  return [
    deleteState('channels.notice'),
    invoke(
      'projects.social.connections.disconnect',
      { connectionId: selectedChannelConnectionId(), targetId: selectedChannelTargetId() },
      { result: SLOTS.disconnect, when: selectedChannelTargetWhen() },
    ),
    setState(
      'channels.notice',
      literal(
        'Disconnect is waiting for the provider to confirm. Select Disconnect again to check.',
      ),
      outcomeIs('revocation-pending'),
    ),
    setState('channels.notice', literal('Account disconnected.'), outcomeIs('revoked')),
    deleteState('channels.connectionId', outcomeIs('revoked')),
    deleteState('channels.targetId', outcomeIs('revoked')),
    invoke(
      'projects.social.connections.list',
      {},
      { result: SLOTS.connections, when: { source: status, operator: 'exists' } },
    ),
  ];
}

/*** Bind account selection, availability, details, and lifecycle actions on Channels. */
function channelManagementBindings(): ComponentDataBindingRegistry {
  return {
    ...channelListBindings(),
    ...channelDetailBindings(),
    'channels-refresh': pressBinding('channels-refresh', 'Button', refreshSelectedChannel()),
    'channels-reconnect': pressBinding('channels-reconnect', 'Button', [
      deleteState('channels.notice'),
      invoke(
        'projects.social.connections.reconnect',
        { connectionId: selectedChannelConnectionId() },
        { result: SLOTS.connect, when: selectedChannelWhen() },
      ),
    ]),
    'channels-disconnect': pressBinding(
      'channels-disconnect',
      'Button',
      disconnectSelectedChannel(),
    ),
  };
}

/***
 * Bind one MetricCard to the number of matching host records. The figure stays a dash until the
 * host list itself has arrived, so an unread or failed list is never reported as zero.
 */
function countBinding(
  componentId: string,
  rows: BindingExpression,
  hostList: BindingExpression,
): ComponentDataBindingRegistry[string] {
  const count: BindingExpression = {
    kind: 'transform',
    value: countOf(rows),
    transforms: ['string'],
  };
  return textBinding(
    componentId,
    {
      kind: 'lookup',
      source: withFallback(countOf(hostList), -1),
      cases: [{ key: -1, value: literal('—') }],
      fallback: count,
    },
    'MetricCard',
    'value',
  );
}

/*** Bind the account list and the platforms without a connection to the host list. */
function channelListBindings(): ComponentDataBindingRegistry {
  return {
    'channels-connected': visibleWhen('channels-connected', connectionsKnown()),
    'channels-summary': visibleWhen('channels-summary', connectionsKnown()),
    'channels-connected-count': countBinding(
      'channels-connected-count',
      connectionsWhere('status', literal('connected')),
      hostConnections(),
    ),
    'channels-disconnected-count': countBinding(
      'channels-disconnected-count',
      connectionsWhere('status', literal('disconnected')),
      hostConnections(),
    ),
    'channels-table': {
      componentId: 'channels-table',
      componentType: 'DataTable',
      props: {
        rows: { value: withFallback(hostConnections(), []) },
        activeRowId: { value: selectedChannelConnectionId() },
      },
      events: {
        rowActivate: selectChannelBindings({
          capability: 'dataTable.rowActivate',
          path: 'payload.rowId',
        }),
      },
    },
    'channels-supported': visibleWhen('channels-supported', hasRecords(unconnectedProviderRows())),
    'channels-supported-table': {
      componentId: 'channels-supported-table',
      componentType: 'DataTable',
      props: { rows: { value: unconnectedProviderRows() } },
      events: {
        action: [...startAuthorization({ capability: 'dataTable.action', path: 'payload.rowId' })],
      },
    },
  };
}

/*** Bind the selected account details to the current host record and its reads. */
function channelDetailBindings(): ComponentDataBindingRegistry {
  const health = slotValue('projects.social.connections.health', SLOTS.health, 'status');
  return {
    'channels-account-provider': textBinding(
      'channels-account-provider',
      providerLabel(itemValue('provider')),
    ),
    'channels-provenance': textBinding(
      'channels-provenance',
      valueLabel(
        itemValue('authorizationProvenance'),
        CONNECTION_PROVENANCE_LABELS,
        CONNECTION_PROVENANCE_LABELS.unknown,
      ),
      'Badge',
      'children',
    ),
    'channels-provenance-copy': textBinding(
      'channels-provenance-copy',
      valueLabel(
        itemValue('authorizationProvenance'),
        CONNECTION_PROVENANCE_DESCRIPTIONS,
        UNKNOWN_PROVENANCE_DESCRIPTION,
      ),
    ),
    'channels-account-id': textBinding('channels-account-id', itemValue('accountId')),
    'channels-status': {
      componentId: 'channels-status',
      componentType: 'Badge',
      props: {
        children: { value: valueLabel(itemValue('status'), CONNECTION_STATUS_LABELS, 'Unknown') },
        color: { value: statusColor(itemValue('status'), CONNECTION_STATUS_COLORS) },
      },
    },
    'channels-account-icon': textBinding(
      'channels-account-icon',
      providerIconName(itemValue('provider')),
      'Icon',
      'name',
    ),
    'channels-destination-id': textBinding(
      'channels-destination-id',
      withFallback(stateValue('channels.targetId'), 'No publishing destination returned.'),
    ),
    'channels-health': {
      componentId: 'channels-health',
      componentType: 'Badge',
      props: {
        children: { value: valueLabel(health, CONNECTION_HEALTH_LABELS, 'Not checked') },
        color: { value: statusColor(health, CONNECTION_HEALTH_COLORS) },
      },
    },
    // The host refuses to refresh a connection whose origin it did not record.
    'channels-refresh-region': visibleWhen('channels-refresh-region', {
      kind: 'lookup',
      source: itemValue('authorizationProvenance'),
      cases: [{ key: 'unknown', value: literal(false) }],
      fallback: {
        kind: 'lookup',
        source: itemValue('status'),
        cases: [{ key: 'disconnected', value: literal(false) }],
        fallback: literal(true),
      },
    }),
    'channels-disconnect-region': visibleWhen(
      'channels-disconnect-region',
      hasValue('channels.targetId'),
    ),
  };
}

/*** Compose the responsive host-backed Channels screen without placing credentials in the manifest. */
function channelsScreen(): ScreenSpec {
  return {
    id: 'channels',
    name: 'Channels',
    title: 'Channels',
    description: 'Inspect and manage host-authorized publishing channels.',
    dataLoaders: [
      {
        capability: apiCapability('projects.social.connections.list'),
        result: SLOTS.connections,
      },
    ],
    root: moreChildRoot('channels', { scroll: true, width: 'wide' }, [
      view(
        'channels-layout',
        {
          direction: { base: 'column', xl: 'row' },
          gap: 'm',
          p: 'm',
          align: { base: 'stretch', xl: 'flex-start' },
        },
        [channelListPane(), channelDetailPane()],
      ),
    ]),
  };
}

/*** Create one host-counted summary figure. */
function metric(id: string, label: string, icon: string): UiNode {
  return view(`${id}-item`, { flex: 1 }, [
    {
      id,
      type: 'MetricCard',
      props: { label, value: '—', compact: true, icon: { name: icon, provider: 'Ionicons' } },
    },
  ]);
}

/*** Compose the connected accounts and the platforms that can still be connected. */
function channelListPane(): UiNode {
  return view('channels-master-pane', { flex: 58, minWidth: 0, accessibilityLabel: 'Channels' }, [
    card(
      'channels-master-card',
      [
        createHeadingNode('channels-title', 'Channels', 1),
        copy('channels-subtitle', 'Manage your connected social media accounts.', 'body'),
        view(
          'channels-summary',
          { direction: { base: 'column', sm: 'row' }, gap: 's', when: false },
          [
            metric('channels-connected-count', 'Connected accounts', 'link-outline'),
            metric('channels-disconnected-count', 'Disconnected', 'unlink-outline'),
          ],
        ),
        ...connectionControls('channels', 'channels-connect'),
        view('channels-connected', { gap: 's', when: false }, [
          createHeadingNode('channels-connected-title', 'Your accounts', 2),
          responsiveTable(
            {
              id: 'channels-table',
              type: 'DataTable',
              props: {
                rows: [],
                rowKey: 'connectionId',
                density: 'comfortable',
                emptyTitle: 'No accounts connected',
                emptyDescription: 'Connect a platform to start publishing.',
                columns: [
                  {
                    id: 'provider',
                    header: 'Platform',
                    cell: providerIconCell(CONNECTION_PROVIDER_LABELS),
                    minWidth: 130,
                  },
                  {
                    id: 'accountId',
                    header: 'Account ID',
                    cell: { kind: 'text', value: 'accountId' },
                    minWidth: 120,
                  },
                  {
                    id: 'authorizationProvenance',
                    header: 'Type',
                    cell: {
                      kind: 'badge',
                      label: 'authorizationProvenance',
                      labels: CONNECTION_PROVENANCE_LABELS,
                      variant: 'outline',
                    },
                    minWidth: 140,
                  },
                  {
                    id: 'status',
                    header: 'Status',
                    cell: {
                      kind: 'badge',
                      label: 'status',
                      colors: CONNECTION_STATUS_COLORS,
                      labels: CONNECTION_STATUS_LABELS,
                      variant: 'soft',
                    },
                    minWidth: 120,
                  },
                ],
              },
            },
            'Account',
            [
              textLine('provider', CONNECTION_PROVIDER_LABELS, true),
              textLine('accountId'),
              badgeLine('status', CONNECTION_STATUS_LABELS),
            ],
          ),
        ]),
        view('channels-supported', { gap: 's', when: false }, [
          createHeadingNode('channels-supported-title', 'Not connected', 2),
          responsiveTable(
            {
              id: 'channels-supported-table',
              type: 'DataTable',
              props: {
                rows: [],
                rowKey: 'providerId',
                density: 'compact',
                columns: [
                  {
                    id: 'provider',
                    header: 'Platform',
                    cell: providerIconCell(CONNECTION_PROVIDER_LABELS),
                    minWidth: 130,
                  },
                  {
                    id: 'status',
                    header: 'Status',
                    cell: {
                      kind: 'badge',
                      label: 'status',
                      colors: UNCONNECTED_STATUS_COLORS,
                      variant: 'soft',
                    },
                    minWidth: 120,
                  },
                  {
                    id: 'connect',
                    header: 'Actions',
                    cell: { kind: 'action', actionId: 'connect', label: 'actionLabel' },
                    minWidth: 100,
                  },
                ],
              },
            },
            'Platform',
            [
              textLine('provider', undefined, true),
              textLine('status'),
              { kind: 'action', actionId: 'connect', label: 'actionLabel' },
            ],
          ),
        ]),
      ],
      { tone: 'subtle' },
    ),
  ]);
}

/*** Compose the selected account details; actions exist only for a selected account. */
function channelDetailPane(): UiNode {
  return view(
    'channels-detail-pane',
    { flex: 42, minWidth: 0, accessibilityLabel: 'Selected channel details' },
    [
      card('channels-detail-card', [
        {
          id: 'channels-detail',
          type: 'FlatList',
          props: { emptyText: 'Select an account to see its details.' },
          repeat: {
            source: {
              kind: 'filter',
              source: withFallback(hostConnections(), []),
              rules: [{ path: 'connectionId', value: selectedChannelConnectionId() }],
            },
            itemAlias: 'item',
            keyPath: 'connectionId',
          },
          children: [channelDetail()],
        },
      ]),
    ],
  );
}

/*** Compose one selected account: identity, host-read facts, and its available actions. */
function channelDetail(): UiNode {
  return view('channels-account', { gap: 's' }, [
    view('channels-account-identity', { direction: 'row', align: 'center', gap: 's' }, [
      providerSymbol('channels-account-icon'),
      createHeadingNode('channels-account-provider', 'Channel', 2),
    ]),
    {
      id: 'channels-provenance',
      type: 'Badge',
      props: { children: 'Unknown origin', color: 'neutral', variant: 'outline' },
    },
    copy('channels-provenance-copy', '', 'bodySmall'),
    copy('channels-account-label', 'Account ID', 'label'),
    copy('channels-account-id', '', 'body'),
    copy('channels-status-label', 'Status', 'label'),
    {
      id: 'channels-status',
      type: 'Badge',
      props: { children: 'Unknown', color: 'neutral', variant: 'soft' },
    },
    copy('channels-destination-label', 'Publishing destination ID', 'label'),
    copy('channels-destination-id', 'No publishing destination returned.', 'bodySmall'),
    copy('channels-health-label', 'Connection health', 'label'),
    {
      id: 'channels-health',
      type: 'Badge',
      props: { children: 'Not checked', color: 'neutral', variant: 'soft' },
    },
    view(
      'channels-detail-actions',
      { direction: { base: 'column', md: 'row' }, wrap: true, gap: 's' },
      [
        view('channels-refresh-region', {}, [
          action('channels-refresh', 'Refresh', { variant: 'outline' }),
        ]),
        action('channels-reconnect', 'Reconnect', { variant: 'soft' }),
        view('channels-disconnect-region', { when: false }, [
          action('channels-disconnect', 'Disconnect', { variant: 'outline' }),
        ]),
      ],
    ),
  ]);
}

/*** Enrich every host media record with its authenticated content URL without replacing host metadata. */
function mediaListEnrichment(): NonNullable<BindingInvocation['enrich']> {
  return {
    path: '',
    item: {
      capability: apiCapability('projects.social.media.content'),
      input: {
        mediaId: { capability: 'runtime.repeat.item' as Capability['id'], path: 'mediaId' },
      },
      result: 'content',
    },
  };
}

/*** Read the host media collection with its authenticated thumbnail content attached to each record. */
function mediaListInvocation(): BindingInvocation {
  return {
    capability: apiCapability('projects.social.media.list'),
    enrich: mediaListEnrichment(),
    result: SLOTS.media,
  };
}

/*** Re-read and re-enrich the persisted media listing after an upload or delete completes. */
function refreshMedia(when?: EventBinding['when']): readonly EventBinding[] {
  return [{ target: mediaListInvocation(), ...(when === undefined ? {} : { when }) }];
}

/***
 * Upload to the library without touching any draft. The refresh runs only after a stored result,
 * so a failed upload stays the last reported operation.
 */
function libraryUploadRequests(): readonly EventBinding[] {
  return [
    invoke(
      'projects.social.media.upload',
      { body: { capability: 'uploader.uploadRequest', path: 'payload.asset' } },
      { result: SLOTS.upload },
    ),
    ...refreshMedia({
      source: slotValue('projects.social.media.upload', SLOTS.upload, 'mediaId'),
      operator: 'exists',
    }),
  ];
}

/*** Start a new post from the selected asset after pending edits of the open draft are saved. */
function libraryNewPost(): readonly EventBinding[] {
  const mediaId = stateValue('library.selectedMediaId');
  const when = whenAll({ mediaId });
  return [
    ...afterDraftSaved(
      [...resetComposer(), ...openComposerWithSelectedMedia()].map((event) => ({
        ...event,
        when,
      })),
    ),
    ...autosaveDraft([mediaId]),
  ];
}

/*** Attach the selected asset to the saved draft the button names, leaving its other values. */
function libraryAttachToDraft(): readonly EventBinding[] {
  const draftId = stateValue('draft.id');
  const when = whenAll({ draftId, mediaId: stateValue('library.selectedMediaId') });
  return [
    ...afterDraftSaved(openComposerWithSelectedMedia().map((event) => ({ ...event, when }))),
    ...autosaveDraft([draftId]),
  ];
}

/*** Put the selected host media and its authenticated preview into the composer and show it. */
function openComposerWithSelectedMedia(): readonly EventBinding[] {
  return [
    deleteState('content.selected-media'),
    setState('draft.mediaId', stateValue('library.selectedMediaId')),
    editActiveDestination({
      mediaIds: { kind: 'array', items: [stateValue('library.selectedMediaId')] },
    }),
    setState('content.selected-media', stateValue('library.previewUrl')),
    setState('content.activePane', literal('detail')),
    navigateTo('/content'),
  ];
}

/*** Name the exact draft that attaching an asset changes. */
function libraryAttachLabel(): BindingExpression {
  const title = withFallback(stateValue('draft.title'), '');
  return {
    kind: 'lookup',
    source: title,
    cases: [{ key: '', value: literal('Attach to untitled draft') }],
    fallback: { kind: 'string', parts: [literal('Attach to “'), title, literal('”')] },
  };
}

/*** Bind the two explicit asset usages of one library layout. */
function libraryUsageBindings(prefix: string): ComponentDataBindingRegistry {
  return {
    [`${prefix}-use-in-post`]: {
      ...pressBinding(`${prefix}-use-in-post`, 'Button', libraryAttachToDraft()),
      props: { children: { value: libraryAttachLabel() } },
    },
    [`${prefix}-attach-region`]: visibleWhen(`${prefix}-attach-region`, hasValue('draft.id')),
    [`${prefix}-new-post`]: pressBinding(`${prefix}-new-post`, 'Button', libraryNewPost()),
  };
}

/*** Offer a new post and, only with a saved draft open, attaching to that named draft. */
function libraryUsageActions(prefix: string): readonly UiNode[] {
  return [
    view(`${prefix}-attach-region`, { when: false }, [
      action(`${prefix}-use-in-post`, 'Attach to draft'),
    ]),
    action(`${prefix}-new-post`, 'Create new post', { variant: 'outline' }),
    view(`${prefix}-usage-error`, { when: false }, [
      copy(
        `${prefix}-usage-error-copy`,
        'Your current post could not be saved, so nothing changed.',
        'bodySmall',
      ),
    ]),
  ];
}

/*** Remove the selected host media and clear only dependent local selection state. */
function libraryDeleteMedia(): readonly EventBinding[] {
  return [
    invoke('projects.social.media.remove', { mediaId: stateValue('library.selectedMediaId') }),
    deleteState('library.previewUrl'),
    deleteState('library.selectedMediaId'),
    setState('library.selectedMediaIds', literal([])),
    setState('library.activePane', literal('master')),
    ...refreshMedia(),
  ];
}

/*** Refresh the Content Hub after a host action can change its authoritative projection. */
function refreshContent(when?: BindingCondition): readonly EventBinding[] {
  const refresh = [
    invoke(
      'projects.social.drafts.list',
      {},
      { result: SLOTS.drafts, ...(when === undefined ? {} : { when }) },
    ),
    { target: contentInvocation(), ...(when === undefined ? {} : { when }) },
  ];
  return [...refresh, ...clearObsoletePublicationSelection()];
}

/***
 * Clear a publication selection only after its authoritative record is no longer available. Each
 * guard is re-evaluated against current state, so the identity it depends on is removed last.
 */
function clearObsoletePublicationSelection(): readonly EventBinding[] {
  const values: Record<string, BindingExpression> = {
    kind: stateValue('content.selection.0.kind'),
    selectedCount: {
      kind: 'transform',
      value: selectedContentPublicationRows(),
      transforms: ['length'],
    },
  };
  const expected = { kind: literal('publication'), selectedCount: literal(0) };
  const missing = whenAll(values, expected);
  const shown = whenAll(
    { ...values, mode: sessionValue('content.editorMode', 'new') },
    { ...expected, mode: literal('publication') },
  );
  return [
    setState('content.activePane', literal('master'), shown),
    setState('content.editorMode', literal('new'), shown),
    deleteState('content.selectedRowId', missing),
    deleteState('content.selection', missing),
  ];
}

/*** Resolve the Content Hub row activated in the current table event. */
function activatedContentRow(): BindingExpression {
  return {
    kind: 'filter',
    source: slotValue('projects.social.content.list', SLOTS.content),
    rules: [
      {
        path: 'id',
        value: { capability: 'dataTable.rowActivate' as Capability['id'], path: 'payload.rowId' },
      },
    ],
  };
}

/*** Resolve the current authoritative Content Hub record for the selected stable identity. */
function selectedContentRows(): BindingExpression {
  return {
    kind: 'filter',
    source: slotValue('projects.social.content.list', SLOTS.content),
    rules: [{ path: 'id', value: sessionValue('content.selection.0.id', '') }],
  };
}

/*** Keep only the selected publication as it currently exists in the host projection. */
function selectedContentPublicationRows(): BindingExpression {
  return {
    kind: 'filter',
    source: selectedContentRows(),
    rules: [{ path: 'kind', value: literal('publication') }],
  };
}

/*** Determine whether the activated Content Hub row is an editable current draft. */
function pendingContentRowIsDraft(): BindingCondition & { readonly value: BindingExpression } {
  return {
    source: stateValue('content.pendingRow.0.kind'),
    operator: 'eq',
    value: literal('draft'),
  };
}

/*** Determine whether the activated Content Hub row is a read-only publication. */
function pendingContentRowIsPublication(): BindingCondition & {
  readonly value: BindingExpression;
} {
  return {
    source: stateValue('content.pendingRow.0.kind'),
    operator: 'eq',
    value: literal('publication'),
  };
}

/*** Require both the operation guard and a newly materialized host draft result before state changes. */
function successfulDraftOperation(
  operationId: 'projects.social.drafts.read',
  guard: BindingCondition & { readonly value: BindingExpression },
): BindingCondition {
  return {
    source: {
      kind: 'transform',
      value: {
        kind: 'filter',
        source: {
          kind: 'array',
          items: [
            {
              kind: 'object',
              fields: {
                guard: guard.source,
                id: slotValue(operationId, SLOTS.draft, 'id'),
              },
            },
          ],
        },
        rules: [
          { path: 'guard', value: guard.value },
          { path: 'id', value: stateValue('content.pendingRow.0.draftId') },
        ],
        existence: [{ operator: 'exists', path: 'id' }],
      },
      transforms: ['length'],
    },
    operator: 'neq',
    value: literal(0),
  };
}

/*** Restrict composer mutations to the session explicitly established by selection or New post. */
function composerModeIs(
  mode: 'draft' | 'new' | 'publication',
): BindingCondition & { readonly value: BindingExpression } {
  return {
    source: sessionValue('content.editorMode', 'new'),
    operator: 'eq',
    value: literal(mode),
  };
}

/*** Resolve one of the existing Content Hub panes without asking MasterDetail to project it on desktop. */
function contentActivePaneIs(pane: 'master' | 'detail'): BindingExpression {
  return {
    kind: 'lookup',
    source: sessionValue('content.activePane', 'master'),
    cases: [{ key: pane, value: literal(true) }],
    fallback: literal(false),
  };
}

/*** Resolve whether the saved-draft composer is valid for the current Content Hub selection. */
function composerVisibility(): BindingExpression {
  return {
    kind: 'lookup',
    source: sessionValue('content.editorMode', 'new'),
    cases: [
      { key: 'draft', value: literal(true) },
      { key: 'new', value: literal(true) },
    ],
    fallback: literal(false),
  };
}

/*** Resolve whether an authoritative publication is selected for read-only details. */
function publicationDetailsVisibility(): BindingExpression {
  return {
    kind: 'lookup',
    source: { kind: 'transform', value: selectedContentPublicationRows(), transforms: ['length'] },
    cases: [{ key: 0, value: literal(false) }],
    fallback: literal(true),
  };
}

/*** Identify the draft whose post is shown: the pinned one of a publication, else the edited one. */
function shownDraftId(): BindingExpression {
  return {
    kind: 'lookup',
    source: sessionValue('content.editorMode', 'new'),
    cases: [{ key: 'publication', value: stateValue('content.selection.0.draftId') }],
    fallback: stateValue('draft.id'),
  };
}

/***
 * Read one activated current draft into the shared composer without dereferencing publication rows.
 * The activated row stays pending until it can be shown: a publication at once, a draft only after a
 * successful read, so a failed read leaves the previous selection in place.
 */
function selectContentDraft(): readonly EventBinding[] {
  const selectedDraftId = stateValue('content.pendingRow.0.draftId');
  const selectedPublication = pendingContentRowIsPublication();
  const selectedDraft = pendingContentRowIsDraft();
  const readDraft = successfulDraftOperation('projects.social.drafts.read', selectedDraft);
  return afterDraftSaved([
    setState('content.pendingRow', activatedContentRow()),
    setState('content.pendingRowId', {
      capability: 'dataTable.rowActivate' as Capability['id'],
      path: 'payload.rowId',
    }),
    ...commitContentSelection(selectedPublication),
    setState('content.editorMode', literal('publication'), selectedPublication),
    ...clearDraftValues(selectedPublication),
    setState('content.activePane', literal('detail'), selectedPublication),
    invoke(
      'projects.social.drafts.read',
      { draftId: selectedDraftId },
      {
        result: SLOTS.draft,
        when: selectedDraft,
      },
    ),
    ...restoreDraft(readDraft),
  ]);
}

/*** Resolve the authoritative Content publication for a Calendar or queue activation. */
function calendarContentRow(runId: BindingExpression): BindingExpression {
  return {
    kind: 'filter',
    source: slotValue('projects.social.content.list', SLOTS.content),
    rules: [
      { path: 'runId', value: runId },
      { path: 'kind', value: literal('publication') },
    ],
  };
}

/*** Only pending host runs can open a new editable draft revision. */
function pendingCalendarRowIsEditable(): BindingCondition & { readonly value: BindingExpression } {
  const status: BindingExpression = {
    kind: 'lookup',
    source: stateValue('content.pendingRow.0.status'),
    cases: [
      { key: 'pending', value: literal(true) },
      { key: 'waiting_for_approval', value: literal(true) },
    ],
    fallback: literal(false),
  };
  return {
    source: matchingRecords(
      { kind: stateValue('content.pendingRow.0.kind'), status },
      { kind: literal('publication'), status: literal(true) },
    ),
    operator: 'eq',
    value: literal(1),
  };
}

/*** Open the selected host post in the shared composer without changing its pinned run. */
function selectCalendarPost(runId: BindingExpression): readonly EventBinding[] {
  const editable = pendingCalendarRowIsEditable();
  const readDraft = successfulDraftOperation('projects.social.drafts.read', editable);
  return afterDraftSaved([
    setState('queue.selectedPublicationId', runId),
    { target: contentInvocation() },
    setState('content.pendingRow', calendarContentRow(runId)),
    setState('content.pendingRowId', stateValue('content.pendingRow.0.id')),
    invoke(
      'projects.social.drafts.read',
      { draftId: stateValue('content.pendingRow.0.draftId') },
      { result: SLOTS.draft, when: editable },
    ),
    ...restoreDraft(readDraft, stateValue('content.pendingRow.0.destinationIndex')),
    setState('calendar.editorRunId', runId, readDraft),
    setState('publication.runId', runId, readDraft),
    setState('publication.status', stateValue('content.pendingRow.0.status'), readDraft),
    deleteState('publication.approval', readDraft),
    setState(
      'publication.approval',
      stateValue('content.pendingRow.0.approvalStatus'),
      whenAll(
        { read: readDraft.source, approval: stateValue('content.pendingRow.0.approvalStatus') },
        { read: literal(1) },
      ),
    ),
    setState('publication.key', revisionKey(), readDraft),
  ]);
}

/*** Show the Calendar editor only for its still-selected active host publication. */
function calendarComposerVisibility(): BindingExpression {
  return matched(
    matchingRecords(
      {
        editorRunId: stateValue('calendar.editorRunId'),
        selectedRunId: stateValue('queue.selectedPublicationId'),
        editable: composerVisibility(),
        allowed: calendarRunEditable(stateValue('queue.selectedPublicationId')),
        active: countOf(selectedScheduledPublication()),
      },
      {
        selectedRunId: stateValue('calendar.editorRunId'),
        editable: literal(true),
        allowed: literal(true),
        active: literal(1),
      },
    ),
    literal(true),
    literal(false),
  );
}

/*** Follow the current host status when deciding whether a selected run remains editable. */
function calendarRunEditable(runId: BindingExpression): BindingExpression {
  const rows = calendarContentRow(runId);
  const count = (status: string): BindingExpression =>
    countOf({ kind: 'filter', source: rows, rules: [{ path: 'status', value: literal(status) }] });
  return {
    kind: 'lookup',
    source: count('pending'),
    cases: [{ key: 1, value: literal(true) }],
    fallback: {
      kind: 'lookup',
      source: count('waiting_for_approval'),
      cases: [{ key: 1, value: literal(true) }],
      fallback: literal(false),
    },
  };
}

/*** Keep an opened draft from requesting another run while its pinned run is active. */
function calendarTrackedPublicationActive(): BindingExpression {
  return hasRecords({
    kind: 'filter',
    source: scheduledPublicationRows(),
    rules: [{ path: 'id', value: stateValue('calendar.editorRunId') }],
  });
}

/*** Keep only the stable identity of the pending Content Hub row, never its displayed fields. */
function commitContentSelection(when: BindingCondition): readonly EventBinding[] {
  return [
    setState(
      'content.selection',
      {
        kind: 'project',
        source: stateValue('content.pendingRow'),
        fields: { draftId: 'draftId', id: 'id', kind: 'kind' },
      },
      when,
    ),
    setState('content.selectedRowId', stateValue('content.pendingRowId'), when),
  ];
}

/*** Remove every value owned by the previously opened draft. */
function clearDraftValues(when: BindingCondition): readonly EventBinding[] {
  return [
    'draft.id',
    'draft.revision',
    'draft.savedSignature',
    'draft.title',
    'draft.text',
    'draft.mediaId',
    'draft.connectionId',
    'draft.targetId',
    'draft.browseConnectionId',
    'draft.selectedDestinations',
    'draft.selectedIndex',
    'draft.activeDestination',
    'draft.destinations',
    'content.selected-media',
    'schedule.date',
    'schedule.time',
    'publish.mode',
  ].map((path) => deleteState(path, when));
}

/*** Restore the fields, media, and destination of one successfully read draft revision. */
function restoreDraft(
  readDraft: BindingCondition,
  destinationIndex: BindingExpression = literal(0),
): readonly EventBinding[] {
  const read = (path: string): BindingExpression =>
    slotValue('projects.social.drafts.read', SLOTS.draft, path);
  const id = read('id');
  const restore = (statePath: string, path: string): EventBinding =>
    setState(statePath, read(path), whenAll({ id, value: read(path) }));
  const mediaUrl = slotValue('projects.social.media.content', SLOTS.selectedMediaContent, 'url');
  const destination: BindingExpression = {
    kind: 'arrayItem',
    source: read('content.destinations'),
    index: destinationIndex,
    operation: 'select',
  };
  const text: BindingExpression = {
    kind: 'fallback',
    value: stateValue('draft.activeDestination.text'),
    fallback: read('content.text'),
  };
  const mediaId: BindingExpression = {
    kind: 'fallback',
    value: stateValue('draft.activeDestination.mediaIds.0'),
    fallback: read('content.mediaIds.0'),
  };
  const hasMedia = whenAll({ id, mediaId });
  return [
    ...clearDraftValues(readDraft),
    deleteState('calendar.editorRunId', readDraft),
    ...commitContentSelection(readDraft),
    restore('draft.id', 'id'),
    setState('content.editorMode', literal('draft'), readDraft),
    restore('draft.revision', 'revision'),
    restore('draft.title', 'content.title'),
    restore('draft.selectedDestinations', 'content.destinations'),
    setState('draft.activeDestination', destination, whenAll({ id, destination })),
    setState('draft.text', text, whenAll({ id, text })),
    setState('draft.mediaId', mediaId, whenAll({ id, mediaId })),
    setState(
      'draft.connectionId',
      stateValue('draft.activeDestination.connectionId'),
      whenAll({ id, connectionId: stateValue('draft.activeDestination.connectionId') }),
    ),
    setState(
      'draft.targetId',
      stateValue('draft.activeDestination.targetId'),
      whenAll({ id, targetId: stateValue('draft.activeDestination.targetId') }),
    ),
    setState(
      'draft.browseConnectionId',
      stateValue('draft.activeDestination.connectionId'),
      whenAll({ id, connectionId: stateValue('draft.activeDestination.connectionId') }),
    ),
    setState(
      'draft.selectedIndex',
      destinationIndex,
      whenAll({ id, destination: stateValue('draft.activeDestination') }),
    ),
    setState('draft.savedSignature', composerSignature(), readDraft),
    setState('content.activePane', literal('detail'), readDraft),
    ...loadDestinations(
      stateValue('draft.activeDestination.connectionId'),
      whenAll({ id, connectionId: stateValue('draft.activeDestination.connectionId') }),
    ),
    invoke(
      'projects.social.media.content',
      { mediaId },
      { result: SLOTS.selectedMediaContent, when: hasMedia },
    ),
    setState(
      'content.selected-media',
      mediaUrl,
      whenAll({ mediaId: stateValue('draft.mediaId'), url: mediaUrl }),
    ),
  ];
}

/*** Project host metadata and Runtime-enriched authenticated URLs into released MediaExplorer items. */
function mediaExplorerItems(source: BindingExpression): BindingExpression {
  return {
    kind: 'project',
    source,
    fields: {
      id: 'mediaId',
      kind: 'kind',
      name: 'name',
      sizeBytes: 'byteLength',
      thumbnailUri: 'content.url',
    },
  };
}

/*** Read the persisted media listing, empty until the host has responded. */
function libraryMedia(): BindingExpression {
  return {
    kind: 'fallback',
    value: slotValue('projects.social.media.list', SLOTS.media),
    fallback: literal([]),
  };
}

/*** Select the requested host-backed media kind before presenting it through MediaExplorer. */
function libraryMediaItems(): BindingExpression {
  const search = withFallback(stateValue('library.search'), '');
  const filtered = (kind?: 'image' | 'video'): BindingExpression => ({
    kind: 'filter',
    source: libraryMedia(),
    rules: [
      ...(kind === undefined ? [] : [{ path: 'kind', value: literal(kind) }]),
      {
        path: 'name',
        value: search,
        when: { operator: 'neq', source: search, value: literal('') },
      },
    ],
  });
  return {
    kind: 'lookup',
    source: withFallback(stateValue('library.kind'), 'all'),
    cases: [
      { key: 'image', value: mediaExplorerItems(filtered('image')) },
      { key: 'video', value: mediaExplorerItems(filtered('video')) },
    ],
    fallback: mediaExplorerItems(filtered()),
  };
}

/*** Resolve the selected asset from the listing, so a removed asset is no longer selected. */
function librarySelectedMedia(): BindingExpression {
  return {
    kind: 'filter',
    source: libraryMedia(),
    rules: [{ path: 'mediaId', value: stateValue('library.selectedMediaId') }],
  };
}

/*** Choose between the selected-asset presentation and the empty state. */
function libraryHasSelection(selected: boolean): BindingExpression {
  return {
    kind: 'lookup',
    source: { kind: 'transform', value: librarySelectedMedia(), transforms: ['length'] },
    cases: [{ key: 0, value: literal(!selected) }],
    fallback: literal(selected),
  };
}

/*** Label one kind filter, adding the host's count only once the listing has loaded. */
function libraryFilterItem(value: string, label: string, kind?: 'image' | 'video') {
  const listing = slotValue('projects.social.media.list', SLOTS.media);
  const counted: BindingExpression =
    kind === undefined
      ? listing
      : { kind: 'filter', source: listing, rules: [{ path: 'kind', value: literal(kind) }] };
  const fields: Record<string, BindingExpression> = {
    value: literal(value),
    label: withFallback(
      {
        kind: 'string',
        parts: [
          literal(`${label} (`),
          { kind: 'transform', value: counted, transforms: ['length'] },
          literal(')'),
        ],
      },
      label,
    ),
  };
  return { kind: 'object' as const, fields };
}

/*** Name the stored content type in readable form, keeping unknown types verbatim. */
function libraryContentType(): BindingExpression {
  const contentType = slotValue('projects.social.media.read', SLOTS.mediaDetail, 'contentType');
  return {
    kind: 'lookup',
    source: contentType,
    cases: [
      { key: 'image/jpeg', value: literal('Image (JPEG)') },
      { key: 'image/png', value: literal('Image (PNG)') },
      { key: 'image/gif', value: literal('Image (GIF)') },
      { key: 'image/webp', value: literal('Image (WebP)') },
      { key: 'video/mp4', value: literal('Video (MP4)') },
      { key: 'video/quicktime', value: literal('Video (QuickTime)') },
      { key: 'video/webm', value: literal('Video (WebM)') },
    ],
    fallback: withFallback(contentType, '—'),
  };
}

/***
 * Read one lifecycle value of the named library controls only; other operations on the screen
 * leave it unresolved so the authored default applies.
 */
function libraryOperationState(
  nodeIds: readonly string[],
  status: 'error' | 'loading' | 'success',
  value: BindingExpression,
  fallback: BindingExpression,
): BindingExpression {
  return {
    kind: 'lookup',
    source: { capability: 'runtime.eventOperation', path: 'nodeId' },
    cases: nodeIds.map((key) => ({
      key,
      value: {
        kind: 'lookup',
        source: { capability: 'runtime.eventOperation', path: 'status' },
        cases: [{ key: status, value }],
        fallback,
      },
    })),
    fallback,
  };
}

/*** Show one loading or error line while either media grid owns that selection operation state. */
function librarySelectionStatus(
  componentId: string,
  status: 'error' | 'loading',
): ComponentDataBindingRegistry[string] {
  return libraryVisibility(
    componentId,
    libraryOperationState(
      ['library-media-explorer', 'library-compact-media-explorer'],
      status,
      literal(true),
      literal(false),
    ),
  );
}

/***
 * Load details and the authenticated preview from the selection event alone. MediaExplorer emits
 * activation in the same tick, and Runtime's single-flight would reject one of two bound chains.
 */
function libraryGridBinding(componentId: string): ComponentDataBindingRegistry[string] {
  const selection = (path: string): BindingExpression => ({
    capability: 'explorer.selectionChange' as Capability['id'],
    path,
  });
  const mediaId = selection('payload.selectedIds.0');
  const detailId = slotValue('projects.social.media.read', SLOTS.mediaDetail, 'mediaId');
  const url = slotValue('projects.social.media.content', SLOTS.mediaContent, 'url');
  return {
    componentId,
    componentType: 'MediaExplorer',
    props: {
      items: { value: libraryMediaItems() },
      selectedIds: { value: withFallback(stateValue('library.selectedMediaIds'), []) },
    },
    events: {
      selectionChange: [
        setState('library.selectedMediaIds', selection('payload.selectedIds')),
        deleteState('library.previewUrl'),
        deleteState('library.selectedMediaId'),
        setState('library.selectedMediaId', mediaId, { source: mediaId, operator: 'exists' }),
        invoke(
          'projects.social.media.read',
          { mediaId },
          { result: SLOTS.mediaDetail, when: { source: mediaId, operator: 'exists' } },
        ),
        invoke(
          'projects.social.media.content',
          { mediaId },
          { result: SLOTS.mediaContent, when: whenAll({ mediaId, detailId }) },
        ),
        // A skipped read keeps the previous content result, so the current read must have succeeded.
        setState('library.previewUrl', url, whenAll({ mediaId, detailId, url })),
      ],
    },
  };
}

/*** Present the selected asset through the owner tile, which formats its stored size. */
function librarySelectionBinding(componentId: string): ComponentDataBindingRegistry[string] {
  return {
    componentId,
    componentType: 'MediaExplorer',
    props: {
      items: { value: mediaExplorerItems(librarySelectedMedia()) },
      selectedIds: { value: withFallback(stateValue('library.selectedMediaIds'), []) },
    },
  };
}

/*** Report a blocked asset usage next to the buttons of the layout that requested it. */
function libraryUsageError(prefix: string): ComponentDataBindingRegistry[string] {
  return libraryVisibility(
    `${prefix}-usage-error`,
    libraryOperationState(
      [`${prefix}-use-in-post`, `${prefix}-new-post`],
      'error',
      literal(true),
      literal(false),
    ),
  );
}

/*** Show or hide one library region through a boolean Runtime binding. */
function libraryVisibility(
  componentId: string,
  value: BindingExpression,
): ComponentDataBindingRegistry[string] {
  return { componentId, componentType: 'View', props: { when: { value } } };
}

/*** Describe a compact post preview column for publication tables. */
function postPreviewColumn(minWidth: number) {
  return {
    id: 'post',
    header: 'Post',
    minWidth,
    cell: {
      kind: 'stack' as const,
      direction: 'row' as const,
      align: 'center' as const,
      gap: 's' as const,
      children: [
        { kind: 'image' as const, source: 'thumbnail', alt: 'title' },
        { kind: 'text' as const, value: 'title', weight: 'bold' as const },
      ],
    },
  };
}

/*** Give the Calendar the dominant wide column, preserve its host events, and place the queue beneath it. */
function calendarColumn(): UiNode {
  // Seven week columns need about 744 points; a narrower row wraps the side column below.
  const main = { gap: 'm', flex: 65, minWidth: { base: 0, xl: 744 } };
  return view('calendar-dashboard-calendar-column', main, [
    card('calendar-dashboard-calendar', [
      sectionHeader('calendar-dashboard-calendar', 'Content calendar'),
      {
        id: 'calendar-schedule',
        type: 'Calendar',
        props: {
          availableViews: ['week', 'agenda'],
          view: 'week',
          density: 'compact',
          eventPresentation: {
            provider: 'metadata.provider',
            providerIcons: PROVIDER_ICONS,
            providerLabels: SOCIAL_PROVIDER_LABELS,
            status: 'status',
            statusColors: PUBLICATION_STATUS_COLORS,
            statusLabels: RUN_PROGRESS_LABELS,
            thumbnail: 'metadata.media.url',
            title: 'title',
          },
          navigation: 'arrows',
          showToday: true,
          timeZone: 'Europe/Zurich',
          weekLayout: 'fit',
          weekStartsOn: 1,
        },
      },
    ]),
    card('calendar-dashboard-queue', [
      sectionHeader('calendar-dashboard-queue', 'Publishing queue'),
      responsiveTable(
        {
          id: 'scheduled-queue',
          type: 'DataTable',
          props: {
            columns: [
              postPreviewColumn(240),
              {
                id: 'channel',
                header: 'Channel',
                minWidth: 140,
                cell: providerIconCell(SOCIAL_PROVIDER_LABELS),
              },
              {
                id: 'plannedAt',
                header: 'Planned date & time',
                minWidth: 200,
                cell: { kind: 'dateTime', value: 'plannedAt' },
              },
              {
                id: 'approval',
                header: 'Approval',
                minWidth: 160,
                cell: {
                  kind: 'badge',
                  label: 'approval',
                  colors: APPROVAL_STATUS_COLORS,
                  labels: APPROVAL_LABELS,
                  variant: 'soft',
                },
              },
              {
                id: 'status',
                header: 'Publication',
                minWidth: 140,
                cell: {
                  kind: 'badge',
                  label: 'status',
                  colors: PUBLICATION_STATUS_COLORS,
                  labels: RUN_PROGRESS_LABELS,
                  variant: 'soft',
                },
              },
            ],
            density: 'compact',
            emptyDescription: 'Posts appear here from request until they finish or are cancelled.',
            emptyTitle: 'No publications are in progress',
            rowKey: 'id',
            rows: [],
          },
        },
        'Post',
        [
          textLine('title', undefined, true),
          textLine('provider', SOCIAL_PROVIDER_LABELS),
          timeLine('plannedAt'),
          badgeLine('approval', APPROVAL_LABELS),
          badgeLine('status', RUN_PROGRESS_LABELS),
        ],
        'thumbnail',
      ),
      action('scheduled-queue-cancel', 'Cancel selected publication', {
        variant: 'outline',
        size: 's',
      }),
    ]),
  ]);
}

/*** Keep publication history and provider receipts on Calendar until a dedicated released destination owns them. */
function historyColumn(): UiNode {
  const side = { gap: 'm', flex: { base: 0, xl: 35 }, minWidth: { base: 0, xl: 320 } };
  return view('calendar-history-column', side, [
    view('calendar-selection-controls', { align: 'flex-end' }, [
      {
        id: 'calendar-publication-clear-selection',
        type: 'IconButton',
        props: { iconName: 'close', label: 'Close selected publication', variant: 'ghost' },
      },
    ]),
    view('calendar-composer-pane', { gap: 'm' }, [
      composerColumn(),
      copy('calendar-composer-schedule-note', '', 'bodySmall', { emphasis: 'muted' }),
    ]),
    calendarPublicationDetails(),
    card('calendar-dashboard-history', [
      sectionHeader('calendar-dashboard-history', 'Publishing history'),
      copy('published-title', 'Published posts', 'label'),
      responsiveTable(
        {
          id: 'published-list',
          type: 'DataTable',
          props: {
            columns: [
              postPreviewColumn(220),
              {
                id: 'channel',
                header: 'Channel',
                minWidth: 140,
                cell: providerIconCell(SOCIAL_PROVIDER_LABELS),
              },
              {
                id: 'plannedAt',
                header: 'Planned date & time',
                minWidth: 180,
                cell: { kind: 'dateTime', value: 'plannedAt' },
              },
            ],
            density: 'compact',
            emptyTitle: 'No confirmed publications yet',
            rowKey: 'id',
            rows: [],
          },
        },
        'Post',
        [
          textLine('title', undefined, true),
          textLine('provider', SOCIAL_PROVIDER_LABELS),
          timeLine('plannedAt'),
        ],
        'thumbnail',
      ),
      copy('history-title', 'Finished requests', 'label'),
      responsiveTable(
        {
          id: 'history-list',
          type: 'DataTable',
          props: {
            columns: [
              { id: 'post', header: 'Post', accessor: 'title', minWidth: 180 },
              {
                id: 'createdAt',
                header: 'Requested',
                minWidth: 160,
                cell: { kind: 'dateTime', value: 'createdAt' },
              },
              {
                id: 'completedAt',
                header: 'Completed',
                minWidth: 160,
                cell: { kind: 'dateTime', value: 'completedAt' },
              },
              {
                id: 'approval',
                header: 'Approval',
                minWidth: 140,
                cell: {
                  kind: 'badge',
                  label: 'approvalStatus',
                  colors: APPROVAL_STATUS_COLORS,
                  labels: APPROVAL_LABELS,
                  variant: 'soft',
                },
              },
              {
                id: 'status',
                header: 'Status',
                minWidth: 120,
                cell: {
                  kind: 'badge',
                  label: 'status',
                  colors: PUBLICATION_STATUS_COLORS,
                  labels: PUBLICATION_STATUS_LABELS,
                  variant: 'soft',
                },
              },
            ],
            density: 'compact',
            emptyTitle: 'Finished, failed, rejected and cancelled requests appear here.',
            rowKey: 'id',
            rows: [],
          },
        },
        'Post',
        [
          textLine('title', undefined, true),
          timeLine('createdAt'),
          badgeLine('approvalStatus', APPROVAL_LABELS),
          badgeLine('status', PUBLICATION_STATUS_LABELS),
        ],
      ),
      copy('receipts-title', 'Receipts', 'label'),
      {
        id: 'receipt-list',
        type: 'FlatList',
        props: { emptyText: 'Provider receipts appear after a publication succeeds.' },
        repeat: {
          source: {
            kind: 'fallback',
            value: slotValue('projects.social.publications.receipts.list', SLOTS.receipts),
            fallback: literal([]),
          },
          itemAlias: 'item',
          keyPath: 'receiptId',
        },
        children: [
          view('receipt-item', { gap: 'xs' }, [
            copy('receipt-item-provider', 'Provider', 'label'),
            copy('receipt-item-resource', 'Resource', 'caption'),
          ]),
        ],
      },
    ]),
  ]);
}

/** Set each composer group on its own tinted surface. */
const COMPOSER_SURFACE = { gap: 's', p: 'm', radius: 'm', bg: 'background' };

/*** Separate the composer's field groups more clearly than the fields inside one group. */
function composerCard(children: readonly UiNode[]): UiNode {
  return card('content-composer', children);
}

/*** Present one channel or destination as a spaced button that shows whether it is selected. */
function composerChoice(id: string, label: string): UiNode {
  return view(`${id}-item`, { pr: 's', pb: 'xs' }, [action(id, label, { variant: 'outline' })]);
}

/*** Compose the integrated composer that creates drafts, previews channels, and requests publication. */
function composerColumn(): UiNode {
  return view('calendar-dashboard-composer-column', { gap: 'm', minWidth: 0 }, [
    composerCard([
      sectionHeader('content-composer', 'Edit post', [
        {
          id: 'composer-draft-status',
          type: 'Badge',
          props: { children: 'New draft', color: 'neutral', variant: 'soft' },
        },
      ]),
      copy('composer-autosave-note', 'Changes are saved automatically.', 'bodySmall', {
        emphasis: 'muted',
      }),
      view('composer-content-group', COMPOSER_SURFACE, [
        createHeadingNode('composer-content-heading', 'Post', 3),
        field('composer-title-field', 'Internal title', [
          {
            id: 'composer-title-input',
            type: 'TextInput',
            props: { placeholder: 'Internal title', value: '' },
          },
        ]),
        field('composer-caption-field', 'Caption', [
          {
            id: 'composer-caption',
            type: 'TextInput',
            props: { placeholder: 'Write your post…', value: '', multiline: true },
          },
        ]),
      ]),
      view('composer-target-group', COMPOSER_SURFACE, [
        createHeadingNode('composer-target-heading', 'Publish to', 3),
        field('composer-channel-field', 'Channel', [
          {
            id: 'calendar-composer-connections',
            type: 'FlatList',
            props: {
              horizontal: true,
              emptyText: 'No channels connected yet.',
            },
            repeat: {
              source: {
                kind: 'fallback',
                value: slotValue('projects.social.connections.list', SLOTS.connections),
                fallback: literal([]),
              },
              itemAlias: 'item',
              keyPath: 'connectionId',
            },
            children: [composerChoice('composer-connection-choice', 'Channel')],
          },
        ]),
        field('composer-destination-field', 'Destination', [
          {
            id: 'composer-destinations',
            type: 'FlatList',
            props: {
              horizontal: true,
              emptyText: 'Select a channel first.',
            },
            repeat: {
              source: {
                kind: 'filter',
                source: withFallback(stateValue('draft.destinations'), []),
                rules: [
                  { path: 'target.connectionId', value: stateValue('draft.browseConnectionId') },
                ],
              },
              itemAlias: 'item',
              keyPath: 'target.targetId',
            },
            children: [composerChoice('composer-destination-choice', 'Destination')],
          },
        ]),
        field('composer-selected-destinations-field', 'Selected destinations', [
          {
            id: 'composer-selected-destinations',
            type: 'FlatList',
            props: { horizontal: true, emptyText: 'No destinations selected yet.' },
            repeat: {
              source: selectedDestinations(),
              itemAlias: 'item',
            },
            children: [
              composerChoice('composer-selected-destination-choice', 'Destination'),
              action('composer-remove-destination', 'Remove', { variant: 'ghost' }),
            ],
          },
        ]),
      ]),
      view('composer-media-field', COMPOSER_SURFACE, [
        createHeadingNode('composer-media-heading', 'Media', 3),
        view('composer-media-preview', {}, [
          {
            id: 'composer-selected-media',
            type: 'Image',
            props: {
              alt: 'Selected media',
              aspectRatio: 16 / 9,
              fit: 'contain',
              radius: 'm',
              width: '100%',
            },
          },
        ]),
        view('composer-media-actions', { direction: 'row', gap: 's', wrap: 'wrap' }, [
          {
            id: 'composer-media-uploader',
            type: 'Uploader',
            props: { actionLabel: 'Upload image', presentation: 'button', type: 'image' },
          },
          action('composer-choose-media', 'Choose from assets', { variant: 'outline' }),
          view('composer-media-remove', {}, [
            action('composer-remove-media', 'Remove', { variant: 'ghost' }),
          ]),
        ]),
        view('composer-media-unavailable', { when: false }, [
          copy('composer-media-unavailable-copy', 'Image preview is not available.', 'bodySmall'),
        ]),
      ]),
      view('composer-preview-section', COMPOSER_SURFACE, [
        sectionHeader('composer-preview-section', 'Preview', [
          action('composer-preview-draft', 'Preview', { variant: 'outline', disabled: true }),
        ]),
        view('composer-preview-panel', {}, [
          {
            id: 'composer-preview',
            type: 'PostCard',
            props: {
              author: { name: 'Channel' },
              contentOrder: 'mediaFirst',
              tone: 'subtle',
            },
            children: [copy('composer-preview-text', '', 'body')],
            slots: {
              media: [
                {
                  id: 'composer-preview-image',
                  type: 'Image',
                  props: {
                    alt: 'Post media preview',
                    aspectRatio: 16 / 9,
                    fit: 'contain',
                    width: '100%',
                  },
                },
              ],
            },
          },
        ]),
      ]),
      view('composer-publishing-group', COMPOSER_SURFACE, [
        createHeadingNode('composer-publishing-heading', 'Publication', 3),
        view('composer-publish-mode-field', {}, [
          field('composer-publish-mode-group', 'When to publish', [
            {
              id: 'composer-publish-mode',
              type: 'SegmentedControl',
              props: {
                value: 'later',
                items: [
                  { value: 'now', label: 'Publish now' },
                  { value: 'later', label: 'Schedule for later' },
                ],
                presentation: 'text',
              },
            },
          ]),
        ]),
        field('composer-schedule-field', 'Date & time', [
          view(
            'composer-schedule-pickers',
            { direction: { base: 'column', sm: 'row' }, gap: 's' },
            [
              {
                id: 'schedule-date',
                type: 'DatePicker',
                props: { label: 'Date', placeholder: 'Choose date', value: null },
              },
              {
                id: 'schedule-time',
                type: 'TimePicker',
                props: {
                  label: 'Time',
                  placeholder: 'Choose time',
                  stepMinutes: 30,
                  value: null,
                },
              },
            ],
          ),
          copy('composer-schedule-time-zone', 'Time zone: Europe/Zurich', 'caption'),
        ]),
      ]),
      view('composer-requirements-region', {}, [copy('composer-requirements', '', 'bodySmall')]),
      view('composer-feedback-region', { gap: 'xs' }, [
        copy('composer-publication-status', '', 'bodySmall'),
        view('composer-check-status-action', { direction: 'row' }, [
          action('composer-check-status', 'Check status', { variant: 'ghost', size: 's' }),
        ]),
      ]),
      view(
        'composer-draft-actions',
        { direction: 'row', gap: 's', justify: 'flex-end', wrap: 'wrap' },
        [
          view('composer-publish-now-action', {}, [
            action('composer-publish-now', 'Publish post', { disabled: true }),
          ]),
          view('composer-schedule-action', {}, [
            action('schedule-confirm', 'Schedule post', { disabled: true }),
          ]),
          view('composer-review-action', {}, [
            action('composer-review-approval', 'Review approval'),
          ]),
        ],
      ),
      composerDeletion(),
    ]),
  ]);
}

/*** Offer draft deletion behind an explicit confirmation. */
function composerDeletion(): UiNode {
  return view('composer-delete', { gap: 's', when: false }, [
    view('composer-delete-request', { direction: 'row' }, [
      action('composer-delete-draft', 'Delete draft', {
        variant: 'ghost',
        color: 'danger',
        leadingIcon: { name: 'trash-outline', provider: 'Ionicons' },
      }),
    ]),
    view('composer-delete-confirmation', { gap: 's', when: false }, [
      copy('composer-delete-question', 'Delete this draft? This cannot be undone.', 'label'),
      view('composer-delete-choices', { direction: 'row', gap: 's', wrap: 'wrap' }, [
        action('composer-delete-keep', 'Keep draft', { variant: 'outline' }),
        action('composer-delete-confirm', 'Delete permanently', { color: 'danger' }),
      ]),
    ]),
    copy('composer-delete-feedback', '', 'bodySmall', { accessibilityLiveRegion: 'polite' }),
  ]);
}

/*** Render the selected authoritative publication without exposing draft mutations. */
function publicationDetailsColumn(): UiNode {
  return view('content-publication-details', { gap: 'm' }, [
    card('content-publication-details-card', [
      createHeadingNode('content-publication-title', 'Selected publication', 2),
      {
        id: 'content-publication-record',
        type: 'View',
        props: {},
        repeat: {
          source: selectedContentPublicationRows(),
          itemAlias: 'item',
          keyPath: 'id',
          empty: [
            copy(
              'content-publication-unavailable',
              'This publication is no longer available in the host projection.',
              'bodySmall',
            ),
          ],
        },
        children: [
          ...publicationSummary('content-publication'),
          field('content-publication-approval', 'Approval', [
            copy('content-publication-approval-value', '—', 'bodySmall'),
          ]),
          field('content-publication-draft', 'Draft', [
            copy('content-publication-draft-value', '—', 'bodySmall'),
          ]),
          field('content-publication-revision', 'Revision', [
            copy('content-publication-revision-value', '—', 'bodySmall'),
          ]),
        ],
      },
    ]),
  ]);
}

/*** Compose the read-only title, channel, planned time, and status of one publication. */
function publicationSummary(prefix: string): UiNode[] {
  return [
    copy(`${prefix}-title-value`, '—', 'body'),
    field(`${prefix}-channel`, 'Channel', [
      view(`${prefix}-channel-row`, { direction: 'row', align: 'center', gap: 's' }, [
        providerSymbol(`${prefix}-channel-icon`),
        copy(`${prefix}-channel-value`, '—', 'body'),
      ]),
    ]),
    field(`${prefix}-planned-at`, 'Planned date & time', [
      {
        id: `${prefix}-planned-at-value`,
        type: 'DataTable',
        props: {
          columns: [
            {
              id: 'plannedAt',
              header: 'Workspace time',
              cell: { kind: 'dateTime', value: 'plannedAt' },
            },
          ],
          density: 'compact',
          emptyTitle: 'No planned time',
          rowKey: 'id',
          rows: [],
        },
      },
    ]),
    field(`${prefix}-status`, 'Status', [copy(`${prefix}-status-value`, '—', 'body')]),
  ];
}

/*** Show the publication activated on the Calendar or in the queue, read live from the host events. */
function calendarPublicationDetails(): UiNode {
  return view('calendar-publication-details', { gap: 'm' }, [
    card('calendar-publication-details-card', [
      view(
        'calendar-publication-detail-header',
        { direction: 'row', align: 'center', justify: 'space-between', gap: 's' },
        [createHeadingNode('calendar-publication-title', 'Selected publication', 2)],
      ),
      {
        id: 'calendar-publication-record',
        type: 'View',
        props: {},
        repeat: {
          source: withFallback(selectedScheduledPublication(), []),
          itemAlias: 'item',
          keyPath: 'id',
          empty: [
            copy(
              'calendar-publication-unavailable',
              'Details are unavailable for this publication. It may no longer be scheduled.',
              'bodySmall',
            ),
          ],
        },
        children: [
          view('calendar-publication-summary', { gap: 's' }, [
            view('calendar-publication-media', {}, [
              { id: 'calendar-publication-image', type: 'Image', props: { alt: 'Post media' } },
            ]),
            ...publicationSummary('calendar-publication'),
            field('calendar-publication-approval', 'Approval', [
              copy('calendar-publication-approval-value', '—', 'body'),
            ]),
          ]),
        ],
      },
    ]),
  ]);
}

/*** Keep only the host event of the activated run that still carries its pinned publication data. */
function selectedScheduledPublication(): BindingExpression {
  return {
    kind: 'filter',
    source: scheduledPublicationRows(),
    rules: [{ path: 'id', value: stateValue('queue.selectedPublicationId') }],
    existence: [{ operator: 'exists', path: 'provider' }],
  };
}

/*** Confirm that the cancellation response belongs to the selected publication. */
function cancelledSelectedPublication(): BindingCondition {
  return whenAll(
    {
      id: slotValue('projects.social.publications.cancel', SLOTS.cancellation, 'id'),
      status: slotValue('projects.social.publications.cancel', SLOTS.cancellation, 'status'),
    },
    { id: stateValue('queue.selectedPublicationId'), status: literal('cancelled') },
  );
}

/*** List every publication attempt of the shown post from the owner's draft listing. */
function postPublicationHistory(): UiNode {
  return view('content-post-history', { gap: 'm' }, [
    card('content-post-history-card', [
      createHeadingNode('content-post-history-title', 'Publication history', 3),
      {
        id: 'content-post-history-record',
        type: 'View',
        props: {},
        repeat: {
          source: withFallback(
            {
              kind: 'filter',
              source: slotValue('projects.social.drafts.list', SLOTS.drafts),
              rules: [{ path: 'id', value: shownDraftId() }],
            },
            [],
          ),
          itemAlias: 'item',
          keyPath: 'id',
          empty: [
            copy('content-post-history-unavailable', 'Publication history is unavailable.', 'body'),
          ],
        },
        children: [
          responsiveTable(
            {
              id: 'content-post-history-table',
              type: 'DataTable',
              props: {
                columns: [
                  {
                    id: 'title',
                    header: 'Post',
                    minWidth: 160,
                    cell: { kind: 'text', value: 'title' },
                  },
                  {
                    id: 'channel',
                    header: 'Channel',
                    minWidth: 120,
                    cell: providerIconCell(SOCIAL_PROVIDER_LABELS),
                  },
                  {
                    id: 'plannedAt',
                    header: 'Planned date & time',
                    minWidth: 180,
                    cell: { kind: 'dateTime', value: 'plannedAt' },
                  },
                  {
                    id: 'approval',
                    header: 'Approval',
                    minWidth: 140,
                    cell: {
                      kind: 'badge',
                      label: 'approval',
                      colors: APPROVAL_STATUS_COLORS,
                      labels: APPROVAL_LABELS,
                      variant: 'soft',
                    },
                  },
                  {
                    id: 'status',
                    header: 'Status',
                    minWidth: 140,
                    cell: {
                      kind: 'badge',
                      label: 'status',
                      colors: PUBLICATION_STATUS_COLORS,
                      labels: PUBLICATION_STATUS_LABELS,
                      variant: 'soft',
                    },
                  },
                  {
                    id: 'revision',
                    header: 'Revision',
                    cell: { kind: 'text', value: 'revision' },
                  },
                  {
                    id: 'destination',
                    header: 'Destination',
                    minWidth: 140,
                    cell: { kind: 'text', value: 'destination' },
                  },
                  { id: 'run', header: 'Run', minWidth: 140, cell: { kind: 'text', value: 'id' } },
                ],
                density: 'compact',
                emptyTitle: 'No publication attempts yet',
                rowKey: 'id',
                rows: [],
              },
            },
            'Post',
            [
              textLine('title', undefined, true),
              textLine('provider', SOCIAL_PROVIDER_LABELS),
              textLine('destination'),
              timeLine('plannedAt'),
              badgeLine('approval', APPROVAL_LABELS),
              badgeLine('status', PUBLICATION_STATUS_LABELS),
            ],
          ),
        ],
      },
    ]),
  ]);
}

/*** Read the one workspace time zone shared by the zone selection, the Calendar, and scheduling. */
function workspaceTimeZone(): BindingExpression {
  return sessionValue('workspace.timeZone', 'Europe/Zurich');
}

/*** Send the selected civil date and time with their zone, leaving instant resolution to the host. */
function localSchedule(): Record<'localDate' | 'localTime' | 'timeZone', BindingExpression> {
  return {
    localDate: stateValue('schedule.date'),
    localTime: stateValue('schedule.time'),
    timeZone: workspaceTimeZone(),
  };
}

/*** Explain a declared schedule rejection; every other failure keeps Runtime's generic message. */
function operationFailureMessage(): BindingExpression {
  const inZone = (before: string, after: string): BindingExpression => ({
    kind: 'string',
    parts: [literal(before), workspaceTimeZone(), literal(after)],
  });
  return {
    kind: 'lookup',
    source: eventOperationValue('errorCode'),
    cases: [
      {
        key: 'invalid_local_time',
        value: literal('This date or time is not valid. Choose the date and time again.'),
      },
      {
        key: 'invalid_time_zone',
        value: inZone('The time zone ', ' is not supported. Choose another workspace time zone.'),
      },
      {
        key: 'nonexistent_local_time',
        value: inZone(
          'This time does not exist in ',
          ' because the clocks skip it. Choose another time.',
        ),
      },
      {
        key: 'ambiguous_local_time',
        value: inZone(
          'This time occurs twice in ',
          ' because the clocks are set back. Choose a time outside the repeated period.',
        ),
      },
      {
        key: 'past_local_time',
        value: inZone('This time has already passed in ', '. Choose a future date and time.'),
      },
    ],
    fallback: eventOperationValue('errorMessage'),
  };
}
/*** Explain a failed composer upload; other states keep the Uploader's own validation message. */
function composerUploadError(): BindingExpression {
  return libraryOperationState(
    ['composer-media-uploader'],
    'error',
    {
      kind: 'lookup',
      source: eventOperationValue('capability'),
      cases: [
        {
          key: apiCapability('projects.social.media.upload'),
          value: literal('Upload failed. Your post was not changed.'),
        },
      ],
      fallback: eventOperationValue('errorMessage'),
    },
    { kind: 'transform', value: literal(null), transforms: ['string'] },
  );
}

/*** Upload one image and attach it to the current draft only after the host accepted it. */
function composerUpload(): readonly EventBinding[] {
  const mediaId = slotValue('projects.social.media.upload', SLOTS.upload, 'mediaId');
  const url = slotValue('projects.social.media.content', SLOTS.selectedMediaContent, 'url');
  const uploaded = whenAll({ mediaId });
  return [
    invoke(
      'projects.social.media.upload',
      { body: { capability: 'uploader.uploadRequest', path: 'payload.asset' } },
      { result: SLOTS.upload },
    ),
    setState('draft.mediaId', mediaId, uploaded),
    editActiveDestination({ mediaIds: { kind: 'array', items: [mediaId] } }),
    deleteState('content.selected-media', uploaded),
    ...refreshMedia().map((event) => ({ ...event, when: uploaded })),
    invoke(
      'projects.social.media.content',
      { mediaId },
      { result: SLOTS.selectedMediaContent, when: uploaded },
    ),
    setState('content.selected-media', url, whenAll({ mediaId, url })),
    ...autosaveDraft([mediaId]),
  ];
}

/*** Prepare a host preview of the saved revision and retain it under that revision. */
function previewRequest(): readonly EventBinding[] {
  const requirements = requestRequirements();
  const provider = slotValue('projects.social.preview.prepare', SLOTS.preview, 'target.provider');
  const text = slotValue('projects.social.preview.prepare', SLOTS.preview, 'text');
  const prepared = whenAll({ requested: stateValue('preview.requested'), provider });
  return afterDraftSaved([
    deleteState('preview.requested'),
    deleteState('preview.key'),
    setState(
      'preview.requested',
      revisionKey(),
      whenAll(requirements.values, requirements.expected),
    ),
    invoke('projects.social.preview.prepare', savedDraftSelection(), {
      result: SLOTS.preview,
      when: whenAll(requirements.values, requirements.expected),
    }),
    setState('preview.provider', provider, prepared),
    setState('preview.text', withFallback(text, ''), prepared),
    setState('preview.key', stateValue('preview.requested'), prepared),
  ]);
}

/*** Store the run status and approval decision the host reports for the tracked run. */
function readPublicationState(when: BindingCondition): readonly EventBinding[] {
  const runId = stateValue('publication.runId');
  const execution = (path: string) =>
    slotValue('projects.social.publications.execution.status', SLOTS.execution, path);
  const approval = (path: string) =>
    slotValue('projects.social.publications.approval.status', SLOTS.approval, path);
  return [
    invoke(
      'projects.social.publications.approval.status',
      { runId },
      { result: SLOTS.approval, when },
    ),
    setState(
      'publication.approval',
      approval('status'),
      whenAll({ id: approval('runId'), runId, status: approval('status') }, { id: runId }),
    ),
    invoke(
      'projects.social.publications.execution.status',
      { runId },
      { result: SLOTS.execution, when },
    ),
    setState(
      'publication.status',
      execution('status'),
      whenAll({ id: execution('id'), runId, status: execution('status') }, { id: runId }),
    ),
  ];
}

/*** Keep a resolved decision on the composer when it belongs to the tracked run. */
function trackApprovalDecision(): EventBinding {
  const approval = (path: string) =>
    slotValue('projects.social.publications.approval.resolve', SLOTS.approvalDecision, path);
  const runId = stateValue('publication.runId');
  return setState(
    'publication.approval',
    approval('status'),
    whenAll({ id: approval('runId'), runId, status: approval('status') }, { id: runId }),
  );
}

/*** Request publication of the saved revision and refresh projections once after acceptance. */
function publicationRequestEvents(
  operationId: 'projects.social.publications.publish' | 'projects.social.publications.schedule',
  mode: 'later' | 'now',
): readonly EventBinding[] {
  const requirements = requestRequirements(mode);
  const ready = whenAll(
    {
      ...requirements.values,
      outstanding: publicationOutstanding(),
      calendarActive: calendarTrackedPublicationActive(),
    },
    { ...requirements.expected, outstanding: literal(false), calendarActive: literal(false) },
  );
  const requested = whenAll({ requested: stateValue('publication.requested') });
  const runId = slotValue(operationId, SLOTS.publication, 'run.id');
  const accepted = whenAll({ requested: stateValue('publication.requested'), runId });
  return afterDraftSaved([
    deleteState('publication.requested'),
    setState('publication.requested', revisionKey(), ready),
    deleteState('publication.key', requested),
    invoke(
      operationId,
      { ...savedDraftSelection(), ...(mode === 'later' ? localSchedule() : {}) },
      { result: SLOTS.publication, when: requested },
    ),
    setState(
      'publication.status',
      withFallback(slotValue(operationId, SLOTS.publication, 'run.status'), ''),
      accepted,
    ),
    setState('publication.runId', runId, accepted),
    setState('publication.approval', literal(''), accepted),
    ...readPublicationState(accepted),
    setState('publication.key', stateValue('publication.requested'), accepted),
    ...refreshPublications(accepted),
    ...refreshContent(accepted),
    ...closeContentEditor(accepted),
  ]);
}

/*** Disable an action until all of its requirements hold. */
function unavailable(requirements: {
  values: Record<string, BindingExpression>;
  expected: Record<string, BindingExpression>;
}): BindingExpression {
  return matched(
    matchingRecords(requirements.values, requirements.expected),
    literal(false),
    literal(true),
  );
}

/*** Disable a publication request that lacks requirements or would repeat an outstanding run. */
function publicationUnavailable(mode: 'later' | 'now'): BindingExpression {
  return {
    kind: 'lookup',
    source: calendarTrackedPublicationActive(),
    cases: [{ key: true, value: literal(true) }],
    fallback: {
      kind: 'lookup',
      source: publicationOutstanding(),
      cases: [{ key: true, value: literal(true) }],
      fallback: unavailable(requestPrerequisites(mode)),
    },
  };
}

/*** Show one publishing choice's controls only while it is selected. */
function publishModeIs(mode: 'later' | 'now'): BindingExpression {
  return {
    kind: 'lookup',
    source: sessionValue('publish.mode', 'later'),
    cases: [{ key: mode, value: literal(true) }],
    fallback: literal(false),
  };
}

/*** Show a region only while no approval is outstanding for the unchanged revision. */
function unlessAwaitingApproval(visible: BindingExpression): BindingExpression {
  return {
    kind: 'lookup',
    source: publicationPhaseIs('awaiting'),
    cases: [{ key: true, value: literal(false) }],
    fallback: visible,
  };
}

/*** Show a region only while its bound text has content, so empty text takes no space. */
function hasText(text: BindingExpression): BindingExpression {
  return {
    kind: 'lookup',
    source: { kind: 'transform', value: text, transforms: ['length'] },
    cases: [{ key: 0, value: literal(false) }],
    fallback: literal(true),
  };
}

/*** Toggle one authored region from a bound condition. */
function visibleWhen(
  componentId: string,
  value: BindingExpression,
): ComponentDataBindingRegistry[string] {
  return { componentId, componentType: 'View', props: { when: { value } } };
}

/***
 * Provider-native metric names asked about per connection provider and source. The host's capability
 * response stays authoritative for what is supported. LinkedIn publishes no metric names.
 */
const ANALYTICS_METRIC_IDS = {
  'facebook-login:account': ['page_impressions', 'page_engaged_users'],
  'facebook-login:publication': ['post_impressions', 'post_engaged_users'],
  'instagram-login:account': [
    'reach',
    'views',
    'accounts_engaged',
    'total_interactions',
    'likes',
    'comments',
    'shares',
    'saves',
    'replies',
  ],
  'instagram-login:publication': [
    'reach',
    'views',
    'total_interactions',
    'likes',
    'comments',
    'shares',
    'saved',
    'follows',
    'profile_visits',
    'ig_reels_avg_watch_time',
    'ig_reels_video_view_total_time',
  ],
  'pinterest:account': ['IMPRESSION', 'SAVE', 'OUTBOUND_CLICK'],
  'pinterest:publication': ['IMPRESSION', 'SAVE', 'OUTBOUND_CLICK'],
};

/*** An observation older than this at request time is reported as stale by Social. */
const ANALYTICS_MAXIMUM_AGE_MS = 3_600_000;

/*** A state entry that is never written, used where a requirement must count as missing. */
function analyticsMissing(): BindingExpression {
  return stateValue('analytics.unset');
}

/*** Read whether account totals or one published post is being measured. */
function analyticsSource(): BindingExpression {
  return sessionValue('analytics.source', 'account');
}

/*** Name the measured content; a publication source without a chosen post has none. */
function analyticsContentKey(): BindingExpression {
  return {
    kind: 'lookup',
    source: analyticsSource(),
    cases: [{ key: 'publication', value: stateValue('analytics.post.0.receipt.resourceId') }],
    fallback: literal('account'),
  };
}

/*** Identify the measured source so that a response is never shown under another selection. */
function analyticsScopeKey(): BindingExpression {
  return {
    kind: 'string',
    parts: [
      stateValue('analytics.connectionId'),
      literal('|'),
      stateValue('analytics.targetId'),
      literal('|'),
      analyticsContentKey(),
    ],
  };
}

/*** Identify one retrieval by its measured source and requested reporting window. */
function analyticsResultKey(): BindingExpression {
  return {
    kind: 'string',
    parts: [
      analyticsScopeKey(),
      literal('|'),
      stateValue('analytics.from'),
      literal('|'),
      stateValue('analytics.to'),
    ],
  };
}

/*** Read the metric names applicable to the chosen provider and source. */
function analyticsCatalog(): BindingExpression {
  return {
    kind: 'lookup',
    source: {
      kind: 'string',
      parts: [stateValue('analytics.provider'), literal(':'), analyticsSource()],
    },
    cases: Object.entries(ANALYTICS_METRIC_IDS).map(([key, value]) => ({
      key,
      value: literal(value),
    })),
    fallback: analyticsMissing(),
  };
}

/*** Read the chosen metric names; an empty choice counts as missing. */
function analyticsMetrics(): BindingExpression {
  const chosen = stateValue('analytics.metrics');
  return {
    kind: 'lookup',
    source: { kind: 'transform', value: chosen, transforms: ['length'] },
    cases: [{ key: 0, value: analyticsMissing() }],
    fallback: chosen,
  };
}

/*** Name the two exclusive host selections: an owned destination or a receipted publication. */
function analyticsSelections() {
  const connectionId = stateValue('analytics.connectionId');
  const targetId = stateValue('analytics.targetId');
  const post = (path: string) => stateValue(`analytics.post.0.${path}`);
  return [
    { mode: 'account', input: { connectionId, targetId }, required: { connectionId, targetId } },
    {
      mode: 'publication',
      input: {
        draftId: post('draftId'),
        revision: post('revision'),
        destinationIndex: post('destinationIndex'),
        contentId: post('receipt.resourceId'),
      },
      required: { targetId, contentId: post('receipt.resourceId') },
    },
  ];
}

/*** Ask the host which of the applicable metric names it supports for the selected source. */
function loadAnalyticsCapabilities(): readonly EventBinding[] {
  const loaded = slotValue('projects.social.analytics.capabilities', SLOTS.analyticsCapabilities);
  const requested = stateValue('analytics.requestedScope');
  return [
    deleteState('analytics.capabilityKey'),
    deleteState('analytics.requestedScope'),
    setState('analytics.requestedScope', analyticsScopeKey()),
    ...analyticsSelections().map(({ mode, input, required }) =>
      invoke(
        'projects.social.analytics.capabilities',
        { ...input, providerMetricIds: analyticsCatalog() },
        {
          result: SLOTS.analyticsCapabilities,
          when: whenAll(
            { ...required, catalog: analyticsCatalog(), mode: analyticsSource() },
            { mode: literal(mode) },
          ),
        },
      ),
    ),
    setState('analytics.capabilityKey', requested, whenAll({ requested, loaded })),
  ];
}

/*** Require a chosen source, supported metrics and both window dates before retrieval. */
function analyticsRetrieveRequirements() {
  return {
    values: {
      scope: analyticsScopeKey(),
      metrics: analyticsMetrics(),
      from: stateValue('analytics.from'),
      to: stateValue('analytics.to'),
    },
    expected: { scope: stateValue('analytics.capabilityKey') },
  };
}

/*** Retrieve observations for the selected source over the chosen whole UTC days. */
function retrieveAnalytics(): readonly EventBinding[] {
  const loaded = slotValue('projects.social.analytics.retrieve', SLOTS.analyticsObservations);
  const requested = stateValue('analytics.requestedResult');
  const { values, expected } = analyticsRetrieveRequirements();
  const boundary = (path: string, time: string): BindingExpression => ({
    kind: 'string',
    parts: [stateValue(path), literal(time)],
  });
  const window: BindingExpression = {
    kind: 'object',
    fields: {
      startedAt: boundary('analytics.from', 'T00:00:00Z'),
      endedAt: boundary('analytics.to', 'T23:59:59Z'),
    },
  };
  return [
    deleteState('analytics.resultKey'),
    deleteState('analytics.requestedResult'),
    setState('analytics.requestedResult', analyticsResultKey(), whenAll(values, expected)),
    ...analyticsSelections().map(({ mode, input, required }) =>
      invoke(
        'projects.social.analytics.retrieve',
        {
          body: {
            kind: 'object',
            fields: {
              ...input,
              providerMetricIds: analyticsMetrics(),
              maximumAgeMs: literal(ANALYTICS_MAXIMUM_AGE_MS),
              window,
            },
          },
        },
        {
          result: SLOTS.analyticsObservations,
          when: whenAll(
            { ...values, ...required, mode: analyticsSource() },
            { ...expected, mode: literal(mode) },
          ),
        },
      ),
    ),
    setState('analytics.resultKey', requested, whenAll({ requested, loaded })),
  ];
}

/*** Forget every choice that depends on a changed part of the selection. */
function clearAnalytics(...paths: readonly string[]): readonly EventBinding[] {
  return [...paths, 'post', 'metrics', 'capabilityKey', 'resultKey'].map((path) =>
    deleteState(`analytics.${path}`),
  );
}

/*** Keep the capability entries of one support kind while they describe the current selection. */
function analyticsCapabilityRows(
  kind: 'supported' | 'unavailable' | 'unsupported',
): BindingExpression {
  const rows: BindingExpression = {
    kind: 'project',
    source: {
      kind: 'filter',
      source: slotValue('projects.social.analytics.capabilities', SLOTS.analyticsCapabilities),
      rules: [{ path: 'availability.kind', value: literal(kind) }],
    },
    fields: {
      id: 'metric.providerMetricId',
      meaning: 'metric.meaning',
      unit: 'metric.unit',
      status: 'availability.kind',
      reason: 'availability.reason',
      scopes: 'availability.missingScopes',
    },
  };
  const current = matchingRecords(
    { scope: analyticsScopeKey() },
    { scope: stateValue('analytics.capabilityKey') },
  );
  return matched(current, rows, literal([]));
}

/*** Read the observations of the current selection with the requested availability. */
function analyticsObservations(
  kind: 'available' | 'unavailable' | 'unsupported',
): BindingExpression {
  return {
    kind: 'filter',
    source: withFallback(
      slotValue('projects.social.analytics.retrieve', SLOTS.analyticsObservations),
      [],
    ),
    rules: [{ path: 'availability.kind', value: literal(kind) }],
  };
}

/*** Flatten observations into table rows without converting units, values or windows. */
function analyticsObservationRows(
  kind: 'available' | 'unavailable' | 'unsupported',
): BindingExpression {
  const available = {
    value: 'availability.value',
    basis: 'availability.basis',
    startedAt: 'window.startedAt',
    endedAt: 'window.endedAt',
    retrievedAt: 'retrievedAt',
    freshness: 'freshness',
    provider: 'provenance.provider',
    accountId: 'provenance.accountId',
    targetId: 'provenance.targetId',
    contentId: 'provenance.contentId',
  };
  return {
    kind: 'project',
    source: analyticsObservations(kind),
    fields: {
      id: 'metric.providerMetricId',
      meaning: 'metric.meaning',
      unit: 'metric.unit',
      ...(kind === 'available'
        ? available
        : {
            status: 'availability.kind',
            reason: 'availability.reason',
            scopes: 'availability.missingScopes',
          }),
    },
  };
}

/*** Show a retrieved region only while it describes the current selection and window. */
function analyticsResultVisible(): BindingExpression {
  return matched(
    matchingRecords({ key: analyticsResultKey() }, { key: stateValue('analytics.resultKey') }),
    literal(true),
    literal(false),
  );
}

/*** Report the latest analytics request truthfully while it runs or after it failed. */
function analyticsRequestStatus(): BindingExpression {
  const status = (loading: string, failed: string): BindingExpression => ({
    kind: 'lookup',
    source: eventOperationValue('status'),
    cases: [
      { key: 'loading', value: literal(loading) },
      {
        key: 'error',
        value: {
          kind: 'lookup',
          source: eventOperationValue('errorCode'),
          cases: [
            {
              key: 'invalid_social_capability_request',
              value: literal('The host rejected this selection or reporting window.'),
            },
          ],
          fallback: literal(failed),
        },
      },
    ],
    fallback: literal(''),
  });
  return {
    kind: 'lookup',
    source: eventOperationValue('capability'),
    cases: [
      {
        key: apiCapability('projects.social.connections.destinations.list'),
        value: status('Loading destinations…', 'Destinations could not be loaded.'),
      },
      {
        key: apiCapability('projects.social.analytics.capabilities'),
        value: status(
          'Checking metric availability…',
          'Metric availability could not be loaded. Nothing is assumed to be supported.',
        ),
      },
      {
        key: apiCapability('projects.social.analytics.retrieve'),
        value: status(
          'Loading analytics…',
          'Analytics are unavailable because the request failed. No values are shown.',
        ),
      },
    ],
    fallback: literal(''),
  };
}

/*** Explain the first missing choice before analytics can be loaded. */
function analyticsHint(): BindingExpression {
  const step = (values: Record<string, BindingExpression>, next: BindingExpression, hint: string) =>
    matched(matchingRecords(values), next, literal(hint));
  const dates = step(
    { from: stateValue('analytics.from'), to: stateValue('analytics.to') },
    literal(''),
    'Choose the first and last day of the reporting window.',
  );
  const metrics = step(
    { metrics: analyticsMetrics() },
    dates,
    'Select at least one supported metric.',
  );
  const post = step(
    { contentId: analyticsContentKey() },
    metrics,
    'Choose a published post of this destination.',
  );
  const catalog = step(
    { catalog: analyticsCatalog() },
    post,
    'No metric names are published for this provider, so nothing can be requested.',
  );
  return step(
    {
      connectionId: stateValue('analytics.connectionId'),
      targetId: stateValue('analytics.targetId'),
    },
    catalog,
    'Choose a provider, account and destination.',
  );
}

/*** Offer host records as Select options. */
function analyticsOptions(
  source: BindingExpression,
  value: string,
  label: string,
): BindingExpression {
  return { kind: 'project', source: withFallback(source, []), fields: { value, label } };
}

/*** Bind one Analytics Select to session state and reset what depends on it. */
function analyticsSelect(
  componentId: string,
  path: string,
  fallback: string,
  then: readonly EventBinding[],
  options?: BindingExpression,
): ComponentDataBindingRegistry[string] {
  return {
    componentId,
    componentType: 'Select',
    props: {
      value: { value: sessionValue(`analytics.${path}`, fallback) },
      ...(options === undefined ? {} : { options: { value: options } }),
    },
    events: {
      valueChange: [
        setState(`analytics.${path}`, {
          capability: 'select.valueChange' as Capability['id'],
          path: 'payload.value',
        }),
        ...then,
      ],
    },
  };
}

/*** Bind one reporting window boundary. */
function analyticsDate(componentId: string, path: string): ComponentDataBindingRegistry[string] {
  return setSessionValue(
    componentId,
    'DatePicker',
    'valueChange',
    'datePicker.valueChange',
    'payload.value',
    `analytics.${path}`,
    null,
  );
}

/*** Bind the text of one repeated observation card. */
function analyticsCardBinding(): ComponentDataBindingRegistry[string] {
  const basis: BindingExpression = {
    kind: 'lookup',
    source: itemValue('availability.basis'),
    cases: [
      { key: 'measured', value: literal('Measured') },
      { key: 'estimated', value: literal('Estimated') },
    ],
    fallback: literal('Measured or estimated not stated'),
  };
  return {
    componentId: 'analytics-metric-card',
    componentType: 'MetricCard',
    props: {
      label: { value: itemValue('metric.providerMetricId') },
      value: {
        value: {
          kind: 'transform',
          value: itemValue('availability.value'),
          transforms: ['string'],
        },
      },
      description: {
        value: {
          kind: 'string',
          parts: [literal('Unit: '), itemValue('metric.unit'), literal(' · '), basis],
        },
      },
    },
  };
}

/*** Bind the Analytics workspace to the published Projects analytics operations. */
function analyticsBindings(): ComponentDataBindingRegistry {
  const connections = slotValue('projects.social.connections.list', SLOTS.connections);
  const drafts = slotValue('projects.social.drafts.list', SLOTS.drafts);
  const destinations = slotValue(
    'projects.social.connections.destinations.list',
    SLOTS.analyticsDestinations,
  );
  const firstTarget = slotValue(
    'projects.social.connections.destinations.list',
    SLOTS.analyticsDestinations,
    '0.target.targetId',
  );
  const requirements = analyticsRetrieveRequirements();
  const connectionCount: BindingExpression = {
    kind: 'transform',
    value: connections,
    transforms: ['length'],
  };
  const rows = (componentId: string, value: BindingExpression) =>
    textBinding(componentId, value, 'DataTable', 'rows');
  return {
    'analytics-provider-filter': analyticsSelect(
      'analytics-provider-filter',
      'provider',
      '',
      clearAnalytics('connectionId', 'targetId', 'destinations'),
    ),
    'analytics-account-filter': analyticsSelect(
      'analytics-account-filter',
      'connectionId',
      '',
      [
        ...clearAnalytics('targetId', 'destinations'),
        invoke(
          'projects.social.connections.destinations.list',
          { connectionId: stateValue('analytics.connectionId'), operation: 'publish' },
          { result: SLOTS.analyticsDestinations },
        ),
        setState('analytics.destinations', destinations, whenAll({ destinations })),
        setState('analytics.targetId', firstTarget, whenAll({ firstTarget })),
        ...loadAnalyticsCapabilities(),
      ],
      analyticsOptions(
        {
          kind: 'filter',
          source: connections,
          rules: [{ path: 'provider', value: stateValue('analytics.provider') }],
        },
        'connectionId',
        'accountId',
      ),
    ),
    'analytics-destination-filter': analyticsSelect(
      'analytics-destination-filter',
      'targetId',
      '',
      [...clearAnalytics(), ...loadAnalyticsCapabilities()],
      analyticsOptions(stateValue('analytics.destinations'), 'target.targetId', 'target.accountId'),
    ),
    'analytics-source-filter': analyticsSelect('analytics-source-filter', 'source', 'account', [
      ...clearAnalytics(),
      ...loadAnalyticsCapabilities(),
    ]),
    'analytics-connections-status': {
      componentId: 'analytics-connections-status',
      componentType: 'Text',
      props: {
        text: {
          value: {
            kind: 'lookup',
            source: connectionCount,
            cases: [
              { key: 0, value: literal('No channels are connected. Connect one in Channels.') },
            ],
            fallback: {
              kind: 'string',
              parts: [connectionCount, literal(' channel connections available.')],
            },
          },
          loading: { state: 'loading', value: literal('Loading channels…') },
          error: { state: 'error', value: literal('Channels could not be loaded.') },
        },
      },
    },
    'analytics-post-picker': visibleWhen(
      'analytics-post-picker',
      matched(
        matchingRecords({ source: analyticsSource() }, { source: literal('publication') }),
        literal(true),
        literal(false),
      ),
    ),
    'analytics-drafts-status': {
      componentId: 'analytics-drafts-status',
      componentType: 'Text',
      props: {
        text: {
          value: {
            kind: 'lookup',
            source: { kind: 'transform', value: drafts, transforms: ['length'] },
            cases: [{ key: 0, value: literal('No posts exist yet.') }],
            fallback: {
              kind: 'string',
              parts: [
                { kind: 'transform', value: drafts, transforms: ['length'] },
                literal(' posts available.'),
              ],
            },
          },
          loading: { state: 'loading', value: literal('Loading posts…') },
          error: { state: 'error', value: literal('Posts could not be loaded.') },
        },
      },
    },
    'analytics-draft-filter': analyticsSelect(
      'analytics-draft-filter',
      'draftId',
      '',
      clearAnalytics(),
      analyticsOptions(drafts, 'id', 'content.title'),
    ),
    'analytics-publications-table': {
      componentId: 'analytics-publications-table',
      componentType: 'DataTable',
      props: {
        rows: {
          value: {
            kind: 'filter',
            source: withFallback(itemValue('publications'), []),
            rules: [
              { path: 'connectionId', value: stateValue('analytics.connectionId') },
              { path: 'destination', value: stateValue('analytics.targetId') },
              { path: 'status', value: literal('succeeded') },
            ],
            existence: [{ operator: 'exists', path: 'receipt.resourceId' }],
          },
        },
      },
      events: {
        action: [
          ...clearAnalytics(),
          setState('analytics.post', {
            kind: 'filter',
            source: itemValue('publications'),
            rules: [
              {
                path: 'runId',
                value: {
                  capability: 'dataTable.action' as Capability['id'],
                  path: 'payload.rowId',
                },
              },
            ],
          }),
          ...loadAnalyticsCapabilities(),
        ],
      },
    },
    'analytics-post-selected': textBinding('analytics-post-selected', {
      kind: 'fallback',
      value: {
        kind: 'string',
        parts: [
          literal('Selected post: '),
          stateValue('analytics.post.0.title'),
          literal(' · revision '),
          stateValue('analytics.post.0.revision'),
        ],
      },
      fallback: literal('No published post selected.'),
    }),
    'analytics-metric-table': {
      componentId: 'analytics-metric-table',
      componentType: 'DataTable',
      props: {
        rows: { value: analyticsCapabilityRows('supported') },
        selectedRowIds: { value: withFallback(stateValue('analytics.metrics'), []) },
      },
      events: {
        selectionChange: [
          deleteState('analytics.resultKey'),
          setState('analytics.metrics', {
            capability: 'dataTable.selectionChange' as Capability['id'],
            path: 'payload.selectedRowIds',
          }),
        ],
      },
    },
    'analytics-unsupported-table': rows(
      'analytics-unsupported-table',
      analyticsCapabilityRows('unsupported'),
    ),
    'analytics-unready-table': rows(
      'analytics-unready-table',
      analyticsCapabilityRows('unavailable'),
    ),
    'analytics-capabilities-load': pressBinding(
      'analytics-capabilities-load',
      'Button',
      loadAnalyticsCapabilities(),
    ),
    'analytics-window-from': analyticsDate('analytics-window-from', 'from'),
    'analytics-window-to': analyticsDate('analytics-window-to', 'to'),
    'analytics-load': {
      componentId: 'analytics-load',
      componentType: 'Button',
      props: { disabled: { value: unavailable(requirements) } },
      events: { press: [...retrieveAnalytics()] },
    },
    'analytics-hint': textBinding('analytics-hint', analyticsHint()),
    'analytics-status': textBinding('analytics-status', analyticsRequestStatus()),
    'analytics-results': visibleWhen('analytics-results', analyticsResultVisible()),
    'analytics-empty': visibleWhen('analytics-empty', {
      kind: 'lookup',
      source: {
        kind: 'transform',
        value: slotValue('projects.social.analytics.retrieve', SLOTS.analyticsObservations),
        transforms: ['length'],
      },
      cases: [{ key: 0, value: literal(true) }],
      fallback: literal(false),
    }),
    'analytics-metric-card': analyticsCardBinding(),
    'analytics-observation-table': rows(
      'analytics-observation-table',
      analyticsObservationRows('available'),
    ),
    'analytics-unavailable-table': rows(
      'analytics-unavailable-table',
      analyticsObservationRows('unavailable'),
    ),
    'analytics-not-supported-table': rows(
      'analytics-not-supported-table',
      analyticsObservationRows('unsupported'),
    ),
  };
}

/*** Select one pending request and prepare the preview of exactly the revision it pins. */
function selectApproval(): readonly EventBinding[] {
  const rowId: BindingExpression = {
    capability: 'dataTable.rowActivate' as Capability['id'],
    path: 'payload.rowId',
  };
  const pinned = (path: string) => stateValue(`approval.row.0.${path}`);
  const selection = {
    draftId: pinned('draftId'),
    revision: pinned('revision'),
    destinationIndex: pinned('destinationIndex'),
  };
  return [
    deleteState('approval.decision'),
    setState('approval.runId', rowId),
    setState('approval.activePane', literal('detail')),
    setState('approval.row', publicationContentRows(rowId)),
    invoke('projects.social.preview.prepare', selection, {
      result: SLOTS.approvalPreview,
      when: whenAll(selection),
    }),
  ];
}

/*** Show the previewed caption only when it belongs to the listed row's exact revision. */
function approvalCaption(): BindingExpression {
  const preview = (path: string) =>
    slotValue('projects.social.preview.prepare', SLOTS.approvalPreview, path);
  return matched(
    matchingRecords(
      {
        draftId: preview('draftId'),
        revision: preview('revision'),
        destinationIndex: preview('destinationIndex'),
      },
      {
        draftId: itemValue('draftId'),
        revision: itemValue('revision'),
        destinationIndex: itemValue('destinationIndex'),
      },
    ),
    preview('text'),
    literal('The caption of this revision is unavailable.'),
  );
}

/***
 * Resolve the selected pending run once. Only the host's answer for that run clears the selection
 * and re-reads the projections; a decision is never treated as a publication.
 */
function approvalDecision(
  componentId: string,
  approved: boolean,
): ComponentDataBindingRegistry[string] {
  const response = (path: string) =>
    slotValue('projects.social.publications.approval.resolve', SLOTS.approvalDecision, path);
  const runId = stateValue('approval.runId');
  const pending: BindingCondition = {
    source: { kind: 'transform', value: selectedApprovalRows(), transforms: ['length'] },
    operator: 'neq',
    value: literal(0),
  };
  const decided = whenAll(
    { id: response('runId'), runId, status: response('status') },
    { id: runId },
  );
  const decidedTrackedPublication = whenAll(
    {
      resolvedRunId: response('runId'),
      publicationRunId: stateValue('publication.runId'),
      status: response('status'),
    },
    { resolvedRunId: stateValue('publication.runId') },
  );
  return {
    componentId,
    componentType: 'Button',
    props: { disabled: { value: decisionInFlight() } },
    events: {
      press: [
        invoke(
          'projects.social.publications.approval.resolve',
          { runId, approved },
          { result: SLOTS.approvalDecision, when: pending },
        ),
        setState('approval.decision', response('status'), decided),
        trackApprovalDecision(),
        { target: calendarListInvocation(), when: decided },
        ...refreshContent(decided),
        setState('approval.activePane', literal('master'), decided),
        deleteState('approval.runId', decided),
        ...closeContentEditor(decidedTrackedPublication),
      ],
    },
  };
}

/*** Report whether a decision is still on its way to the host. */
function decisionInFlight(): BindingExpression {
  return {
    kind: 'lookup',
    source: {
      kind: 'string',
      parts: [eventOperationValue('capability'), literal(' '), eventOperationValue('status')],
    },
    cases: [
      {
        key: `${apiCapability('projects.social.publications.approval.resolve')} loading`,
        value: literal(true),
      },
    ],
    fallback: literal(false),
  };
}

/*** Confirm a recorded decision, or explain why none was recorded. */
function approvalFeedback(): BindingExpression {
  const recorded = valueLabel(
    withFallback(stateValue('approval.decision'), ''),
    {
      approved: 'Approved. Not published yet. It appears under Published posts once confirmed.',
      rejected: 'Rejected. It will not be published.',
    },
    '',
  );
  return {
    kind: 'lookup',
    source: {
      kind: 'string',
      parts: [eventOperationValue('capability'), literal(' '), eventOperationValue('status')],
    },
    cases: [
      {
        key: `${apiCapability('projects.social.publications.approval.resolve')} error`,
        value: literal('The decision was not recorded. Refresh the inbox and try again.'),
      },
    ],
    fallback: recorded,
  };
}

/*** List only the publications the host confirms as succeeded. */
function publishedRows(): BindingExpression {
  return withFallback(
    {
      kind: 'filter',
      source: {
        kind: 'project',
        source: slotValue('projects.social.content.list', SLOTS.content),
        fields: {
          id: 'id',
          kind: 'kind',
          plannedAt: 'plannedAt',
          provider: 'provider',
          status: 'status',
          thumbnail: 'media.url',
          title: 'title',
        },
        fallbacks: { status: ['kind'] },
      },
      rules: [
        { path: 'kind', value: literal('publication') },
        { path: 'status', value: literal('succeeded') },
      ],
    },
    [],
  );
}

/*** Bind every workspace control to released Runtime events and trusted-host operations. */
const bindings: ComponentDataBindingRegistry = {
  'sign-in-form': {
    componentId: 'sign-in-form',
    componentType: 'SignInForm',
    events: {
      signUp: [
        { target: { capability: 'navigator.navigate', input: { route: literal('/sign-up') } } },
      ],
      submit: [
        {
          target: {
            capability: 'auth.signIn',
            input: {
              identifier: {
                kind: 'object',
                fields: {
                  kind: { capability: 'signInForm.submit', path: 'payload.identifierKind' },
                  value: { capability: 'signInForm.submit', path: 'payload.identifier' },
                },
              },
              password: { capability: 'signInForm.submit', path: 'payload.secret' },
            },
            result: 'social-manager.auth.signIn',
          },
        },
        {
          target: { capability: 'navigator.navigate', input: { route: literal('/onboarding') } },
          when: {
            source: { capability: 'auth.signIn', result: 'social-manager.auth.signIn' },
            operator: 'exists',
          },
        },
      ],
    },
  },
  'sign-up-form': {
    componentId: 'sign-up-form',
    componentType: 'SignUpForm',
    events: {
      signIn: [
        { target: { capability: 'navigator.navigate', input: { route: literal('/sign-in') } } },
      ],
      submit: [
        {
          target: {
            capability: 'auth.signUp',
            input: {
              identifier: {
                kind: 'object',
                fields: {
                  kind: literal('email'),
                  value: { capability: 'signUpForm.submit', path: 'payload.values.email' },
                },
              },
              password: { capability: 'signUpForm.submit', path: 'payload.values.password' },
            },
            result: 'social-manager.auth.signUp',
          },
        },
        {
          target: { capability: 'navigator.navigate', input: { route: literal('/onboarding') } },
          when: {
            source: { capability: 'auth.signUp', result: 'social-manager.auth.signUp' },
            operator: 'exists',
          },
        },
      ],
    },
  },
  'social-manager-sign-out': {
    componentId: 'social-manager-sign-out',
    componentType: 'Button',
    events: {
      press: [
        { target: { capability: 'auth.signOut', result: 'social-manager.auth.signOut' } },
        {
          target: { capability: 'navigator.navigate', input: { route: literal('/sign-in') } },
          when: {
            source: { capability: 'auth.signOut', result: 'social-manager.auth.signOut' },
            operator: 'exists',
          },
        },
      ],
    },
  },
  ...connectionControlBindings('channels', 'channels-connect', 'channels.provider'),
  ...channelManagementBindings(),
  'onboarding-continue': navigate('onboarding-continue', 'Button', '/calendar'),
  'more-channels': navigate('more-channels', 'Card', '/channels'),
  'more-assets': navigate('more-assets', 'Card', '/library'),
  'more-analytics': navigate('more-analytics', 'Card', '/insights'),
  'more-audit': navigate('more-audit', 'Card', '/audit'),
  'more-automation': navigate('more-automation', 'Card', '/automation'),
  'more-pending-count': countBinding(
    'more-pending-count',
    pendingApprovalRows(),
    slotValue('projects.social.publications.calendar.list', SLOTS.calendar),
  ),
  'more-channel-count': countBinding(
    'more-channel-count',
    connectionsWhere('status', literal('connected')),
    hostConnections(),
  ),
  'more-media-count': countBinding(
    'more-media-count',
    libraryMedia(),
    slotValue('projects.social.media.list', SLOTS.media),
  ),
  'channels-back': navigateBack('channels-back', '/more'),
  'library-back': navigateBack('library-back', '/more'),
  'analytics-back': navigateBack('analytics-back', '/more'),
  'audit-back': navigateBack('audit-back', '/more'),
  'automation-back': navigateBack('automation-back', '/more'),
  'content-overview-pane': visibleWhen('content-overview-pane', contentActivePaneIs('master')),
  'content-editor-pane': visibleWhen('content-editor-pane', contentActivePaneIs('detail')),
  'content-search': setSessionValue(
    'content-search',
    'SearchInput',
    'valueChange',
    'searchInput.valueChange',
    'payload.value',
    'content.search',
    '',
  ),
  'content-status-tabs': setSessionValue(
    'content-status-tabs',
    'SegmentedControl',
    'valueChange',
    'segmentedControl.valueChange',
    'payload.value',
    'content.status',
    'all',
  ),
  'content-draft-table': {
    componentId: 'content-draft-table',
    componentType: 'DataTable',
    props: {
      rows: { value: contentRows() },
      timeZone: { value: workspaceTimeZone() },
      activeRowId: { value: sessionValue('content.selectedRowId', '') },
    },
    events: { rowActivate: selectContentDraft() },
  },
  'content-composer-pane': {
    componentId: 'content-composer-pane',
    componentType: 'View',
    props: { when: { value: composerVisibility() } },
  },
  'content-publication-details': {
    componentId: 'content-publication-details',
    componentType: 'View',
    props: { when: { value: publicationDetailsVisibility() } },
  },
  'content-publication-title-value': textBinding(
    'content-publication-title-value',
    itemValue('title'),
  ),
  'content-publication-channel-icon': textBinding(
    'content-publication-channel-icon',
    providerIconName(itemValue('provider')),
    'Icon',
    'name',
  ),
  'content-publication-channel-value': textBinding(
    'content-publication-channel-value',
    valueLabel(itemValue('provider'), SOCIAL_PROVIDER_LABELS, '—'),
  ),
  'content-publication-planned-at-value': {
    componentId: 'content-publication-planned-at-value',
    componentType: 'DataTable',
    props: {
      rows: {
        value: withFallback(
          {
            kind: 'project',
            source: { kind: 'array', items: [itemValue()] },
            fields: { id: 'id', plannedAt: 'plannedAt' },
          },
          [],
        ),
      },
      timeZone: { value: workspaceTimeZone() },
    },
  },
  'content-publication-status-value': textBinding(
    'content-publication-status-value',
    valueLabel(itemValue('status'), PUBLICATION_STATUS_LABELS, '—'),
  ),
  'content-publication-draft-value': textBinding(
    'content-publication-draft-value',
    itemValue('draftId'),
  ),
  'content-publication-revision-value': textBinding(
    'content-publication-revision-value',
    itemValue('revision'),
  ),
  'content-post-history': {
    componentId: 'content-post-history',
    componentType: 'View',
    props: { when: { value: hasText(withFallback(shownDraftId(), '')) } },
  },
  'content-post-history-table': {
    componentId: 'content-post-history-table',
    componentType: 'DataTable',
    props: {
      rows: {
        value: withFallback(
          {
            kind: 'project',
            source: itemValue('publications'),
            fields: {
              approval: 'approvalStatus',
              destination: 'destination',
              id: 'runId',
              plannedAt: 'plannedAt',
              provider: 'provider',
              revision: 'revision',
              status: 'status',
              title: 'title',
            },
          },
          [],
        ),
      },
      timeZone: { value: workspaceTimeZone() },
    },
  },
  'calendar-publication-details': {
    componentId: 'calendar-publication-details',
    componentType: 'View',
    props: {
      when: {
        value: {
          kind: 'lookup',
          source: calendarComposerVisibility(),
          cases: [{ key: true, value: literal(false) }],
          fallback: hasText(withFallback(stateValue('queue.selectedPublicationId'), '')),
        },
      },
    },
  },
  'calendar-selection-controls': visibleWhen(
    'calendar-selection-controls',
    hasText(withFallback(stateValue('queue.selectedPublicationId'), '')),
  ),
  'calendar-publication-media': {
    componentId: 'calendar-publication-media',
    componentType: 'View',
    props: { when: { value: hasText(withFallback(itemValue('thumbnail'), '')) } },
  },
  'calendar-publication-image': textBinding(
    'calendar-publication-image',
    itemValue('thumbnail'),
    'Image',
    'source',
  ),
  'calendar-publication-title-value': textBinding(
    'calendar-publication-title-value',
    itemValue('title'),
  ),
  'calendar-publication-channel-icon': textBinding(
    'calendar-publication-channel-icon',
    providerIconName(itemValue('provider')),
    'Icon',
    'name',
  ),
  'calendar-publication-channel-value': textBinding(
    'calendar-publication-channel-value',
    valueLabel(itemValue('provider'), SOCIAL_PROVIDER_LABELS, '—'),
  ),
  'calendar-publication-planned-at-value': {
    componentId: 'calendar-publication-planned-at-value',
    componentType: 'DataTable',
    props: {
      rows: { value: { kind: 'array', items: [itemValue()] } },
      timeZone: { value: workspaceTimeZone() },
    },
  },
  'calendar-publication-status-value': textBinding(
    'calendar-publication-status-value',
    valueLabel(itemValue('status'), PUBLICATION_STATUS_LABELS, '—'),
  ),
  'calendar-composer-pane': visibleWhen('calendar-composer-pane', calendarComposerVisibility()),
  'calendar-composer-schedule-note': textBinding(
    'calendar-composer-schedule-note',
    literal(
      'Edits save a new draft revision. The scheduled post stays unchanged until cancelled and scheduled again.',
    ),
  ),
  'content-new-post': pressBinding(
    'content-new-post',
    'Button',
    afterDraftSaved([
      ...resetComposer(),
      setState('content.activePane', literal('detail')),
      ...refreshContent(),
    ]),
  ),
  'calendar-new-post': pressBinding(
    'calendar-new-post',
    'Button',
    afterDraftSaved([
      ...resetComposer(),
      setState('content.activePane', literal('detail')),
      navigateTo('/content'),
    ]),
  ),
  'content-list-feedback': textBinding('content-list-feedback', {
    kind: 'lookup',
    source: eventOperationValue('status'),
    cases: [{ key: 'error', value: eventOperationValue('errorMessage') }],
    fallback: literal(''),
  }),
  'content-back-to-list': pressBinding('content-back-to-list', 'Button', [
    setState('content.activePane', literal('master')),
    ...afterDraftSaved(refreshContent()),
  ]),
  'onboarding-ai-provider': setAiProviderMetadata('onboarding-ai-provider'),
  'workspace-name': sessionInput('workspace-name', 'TextInput', 'workspace.name', ''),
  ...connectionControlBindings('onboarding', 'onboarding-connect-provider', 'connection.provider'),
  'library-media-uploader': {
    componentId: 'library-media-uploader',
    componentType: 'Uploader',
    props: {
      errorText: {
        value: libraryOperationState(
          ['library-media-uploader'],
          'error',
          { capability: 'runtime.eventOperation', path: 'errorMessage' },
          // Resolves as missing, which keeps the Uploader's own validation message visible.
          { kind: 'transform', value: literal(null), transforms: ['string'] },
        ),
      },
      uploadState: {
        value: libraryOperationState(
          ['library-media-uploader'],
          'loading',
          literal('uploading'),
          literal('idle'),
        ),
      },
    },
    events: { uploadRequest: [...libraryUploadRequests()] },
  },
  'library-upload-success': libraryVisibility(
    'library-upload-success',
    libraryOperationState(['library-media-uploader'], 'success', literal(true), literal(false)),
  ),
  'library-media-explorer': libraryGridBinding('library-media-explorer'),
  'library-compact-media-explorer': libraryGridBinding('library-compact-media-explorer'),
  'library-media-search': {
    componentId: 'library-media-search',
    componentType: 'SearchInput',
    props: { value: { value: withFallback(stateValue('library.search'), '') } },
    events: {
      valueChange: [
        setState('library.search', {
          capability: 'searchInput.valueChange' as Capability['id'],
          path: 'payload.value',
        }),
      ],
    },
  },
  'library-kind-filter': {
    componentId: 'library-kind-filter',
    componentType: 'SegmentedControl',
    props: {
      value: { value: withFallback(stateValue('library.kind'), 'all') },
      items: {
        value: {
          kind: 'array',
          items: [
            libraryFilterItem('all', 'All'),
            libraryFilterItem('image', 'Images', 'image'),
            libraryFilterItem('video', 'Videos', 'video'),
          ],
        },
      },
    },
    events: {
      valueChange: [
        setState('library.kind', {
          capability: 'segmentedControl.valueChange' as Capability['id'],
          path: 'payload.value',
        }),
      ],
    },
  },
  ...libraryUsageBindings('library'),
  ...libraryUsageBindings('library-compact'),
  'library-usage-error': libraryUsageError('library'),
  'library-compact-usage-error': libraryUsageError('library-compact'),
  'library-delete-media': pressBinding('library-delete-media', 'Button', libraryDeleteMedia()),
  'library-compact-delete-media': pressBinding(
    'library-compact-delete-media',
    'Button',
    libraryDeleteMedia(),
  ),
  'library-detail-empty': libraryVisibility('library-detail-empty', libraryHasSelection(false)),
  'library-detail-content': libraryVisibility('library-detail-content', libraryHasSelection(true)),
  'library-compact-content': libraryVisibility(
    'library-compact-content',
    libraryHasSelection(true),
  ),
  'library-detail-loading': librarySelectionStatus('library-detail-loading', 'loading'),
  'library-detail-error': librarySelectionStatus('library-detail-error', 'error'),
  'library-compact-loading': librarySelectionStatus('library-compact-loading', 'loading'),
  'library-compact-error': librarySelectionStatus('library-compact-error', 'error'),
  'library-detail-selection': librarySelectionBinding('library-detail-selection'),
  'library-compact-selected': librarySelectionBinding('library-compact-selected'),
  'library-detail-metadata': {
    componentId: 'library-detail-metadata',
    componentType: 'DescriptionList',
    props: {
      items: {
        value: {
          kind: 'array',
          items: [
            {
              kind: 'object',
              fields: {
                id: literal('content-type'),
                label: literal('Content type'),
                value: libraryContentType(),
              },
            },
          ],
        },
      },
    },
  },
  'composer-selected-media': {
    componentId: 'composer-selected-media',
    componentType: 'Image',
    props: {
      source: { value: stateValue('content.selected-media') },
    },
  },
  'composer-preview-image': {
    componentId: 'composer-preview-image',
    componentType: 'Image',
    props: {
      source: { value: stateValue('content.selected-media') },
    },
  },
  'calendar-schedule': {
    componentId: 'calendar-schedule',
    componentType: 'Calendar',
    props: {
      events: { value: calendarPublicationEvents() },
      timeZone: { value: workspaceTimeZone() },
      view: {
        value: {
          kind: 'fallback',
          value: stateValue('calendar.view'),
          fallback: literal('week'),
        },
      },
    },
    events: {
      dateChange: [
        setState('calendar.date', { capability: 'calendar.dateChange', path: 'payload.date' }),
      ],
      viewChange: [
        setState('calendar.view', { capability: 'calendar.viewChange', path: 'payload.view' }),
      ],
      eventActivate: [
        ...selectCalendarPost({
          capability: 'calendar.eventActivate',
          path: 'payload.eventId',
        }),
      ],
    },
  },
  'scheduled-queue': {
    componentId: 'scheduled-queue',
    componentType: 'DataTable',
    props: {
      activeRowId: {
        value: {
          kind: 'fallback',
          value: stateValue('queue.selectedPublicationId'),
          fallback: literal(''),
        },
      },
      rows: { value: scheduledPublicationRows() },
      timeZone: { value: workspaceTimeZone() },
    },
    events: {
      rowActivate: [
        ...selectCalendarPost({
          capability: 'dataTable.rowActivate',
          path: 'payload.rowId',
        }),
      ],
    },
  },
  'scheduled-queue-cancel': pressBinding('scheduled-queue-cancel', 'Button', [
    invoke(
      'projects.social.publications.cancel',
      { runId: stateValue('queue.selectedPublicationId') },
      {
        result: SLOTS.cancellation,
        when: { source: stateValue('queue.selectedPublicationId'), operator: 'exists' },
      },
    ),
    ...refreshPublications(),
    ...refreshContent(cancelledSelectedPublication()),
    deleteState('calendar.editorRunId', cancelledSelectedPublication()),
    deleteState('queue.selectedPublicationId', cancelledSelectedPublication()),
  ]),
  'calendar-publication-clear-selection': pressBinding(
    'calendar-publication-clear-selection',
    'IconButton',
    afterDraftSaved([deleteState('queue.selectedPublicationId')]),
  ),
  'approvals-master-detail': {
    componentId: 'approvals-master-detail',
    componentType: 'MasterDetail',
    props: { activePane: { value: sessionValue('approval.activePane', 'master') } },
  },
  'approvals-back': pressBinding('approvals-back', 'Button', [
    setState('approval.activePane', literal('master')),
  ]),
  'approvals-table': {
    componentId: 'approvals-table',
    componentType: 'DataTable',
    props: {
      activeRowId: { value: sessionValue('approval.runId', '') },
      rows: { value: pendingApprovalRows() },
      timeZone: { value: workspaceTimeZone() },
    },
    events: { rowActivate: selectApproval() },
  },
  'approvals-feedback': textBinding('approvals-feedback', approvalFeedback()),
  'approvals-title-value': textBinding('approvals-title-value', itemValue('title')),
  'approvals-channel-icon': textBinding(
    'approvals-channel-icon',
    providerIconName(itemValue('provider')),
    'Icon',
    'name',
  ),
  'approvals-channel-value': textBinding(
    'approvals-channel-value',
    valueLabel(itemValue('provider'), SOCIAL_PROVIDER_LABELS, '—'),
  ),
  'approvals-planned-at-value': {
    componentId: 'approvals-planned-at-value',
    componentType: 'DataTable',
    props: {
      rows: { value: { kind: 'array', items: [itemValue()] } },
      timeZone: { value: workspaceTimeZone() },
    },
  },
  'approvals-status-value': textBinding(
    'approvals-status-value',
    valueLabel(itemValue('approval'), APPROVAL_LABELS, '—'),
  ),
  'approvals-content-region': visibleWhen(
    'approvals-content-region',
    hasText(selectedApprovalRows()),
  ),
  'approvals-caption-value': textBinding('approvals-caption-value', approvalCaption()),
  'approvals-media': visibleWhen(
    'approvals-media',
    hasText(withFallback(itemValue('media.url'), '')),
  ),
  'approvals-image': textBinding('approvals-image', itemValue('media.url'), 'Image', 'source'),
  'approvals-destination-value': textBinding(
    'approvals-destination-value',
    withFallback(itemValue('destination'), '—'),
  ),
  'approvals-actions': visibleWhen('approvals-actions', hasText(selectedApprovalRows())),
  'approvals-approve': approvalDecision('approvals-approve', true),
  'approvals-reject': approvalDecision('approvals-reject', false),
  'published-list': {
    componentId: 'published-list',
    componentType: 'DataTable',
    props: {
      rows: { value: publishedRows() },
      timeZone: { value: workspaceTimeZone() },
    },
  },
  'content-awaiting-approval': visibleWhen(
    'content-awaiting-approval',
    hasText(pendingApprovalRows()),
  ),
  'content-review-approvals': navigate('content-review-approvals', 'Button', '/approvals'),
  'content-publication-approval-value': textBinding(
    'content-publication-approval-value',
    valueLabel(itemValue('approvalStatus'), APPROVAL_LABELS, '—'),
  ),
  'calendar-publication-approval-value': textBinding(
    'calendar-publication-approval-value',
    valueLabel(itemValue('approval'), APPROVAL_LABELS, '—'),
  ),
  'history-list': {
    componentId: 'history-list',
    componentType: 'DataTable',
    props: {
      rows: {
        value: withFallback(
          slotValue('projects.social.publications.history.list', SLOTS.history),
          [],
        ),
      },
      timeZone: { value: workspaceTimeZone() },
    },
  },
  'receipt-item-provider': textBinding(
    'receipt-item-provider',
    providerLabel(itemValue('provider')),
  ),
  'receipt-item-resource': textBinding('receipt-item-resource', itemValue('resourceId')),
  'composer-title-input': withAutosave(
    setSessionValue(
      'composer-title-input',
      'TextInput',
      'changeText',
      'textInput.changeText',
      'payload.value',
      'draft.title',
      '',
    ),
  ),
  'composer-caption': withAutosave({
    ...setSessionValue(
      'composer-caption',
      'TextInput',
      'changeText',
      'textInput.changeText',
      'payload.value',
      'draft.text',
      '',
    ),
    events: {
      changeText: [
        setState('draft.text', {
          capability: 'textInput.changeText' as Capability['id'],
          path: 'payload.value',
        }),
        editActiveDestination({
          text: { capability: 'textInput.changeText' as Capability['id'], path: 'payload.value' },
        }),
      ],
    },
  }),
  'schedule-date': setSessionValue(
    'schedule-date',
    'DatePicker',
    'valueChange',
    'datePicker.valueChange',
    'payload.value',
    'schedule.date',
    null,
  ),
  'schedule-time': setSessionValue(
    'schedule-time',
    'TimePicker',
    'valueChange',
    'timePicker.valueChange',
    'payload.value',
    'schedule.time',
    null,
  ),
  'composer-schedule-time-zone': textBinding('composer-schedule-time-zone', {
    kind: 'string',
    parts: [literal('Time zone: '), workspaceTimeZone()],
  }),
  'workspace-timezone': sessionInput(
    'workspace-timezone',
    'Select',
    'workspace.timeZone',
    'Europe/Zurich',
  ),
  'composer-connection-choice': {
    componentId: 'composer-connection-choice',
    componentType: 'Button',
    props: {
      children: { value: connectionChoiceLabel() },
      leadingIcon: { value: providerButtonIcon(itemValue('provider')) },
      variant: { value: choiceVariant(isSelected('connectionId', 'draft.browseConnectionId')) },
    },
    events: {
      press: [
        setState('draft.browseConnectionId', itemValue('connectionId')),
        ...loadDestinations(itemValue('connectionId')),
        ...addDestination(
          itemValue('connectionId'),
          slotValue(
            'projects.social.connections.destinations.list',
            SLOTS.destinations,
            '0.target.targetId',
          ),
          whenAll(
            {
              first: slotValue(
                'projects.social.connections.destinations.list',
                SLOTS.destinations,
                '0.target.targetId',
              ),
              count: countOf(selectedDestinations()),
            },
            { count: literal(0) },
          ),
        ),
      ],
    },
  },
  'composer-destination-choice': {
    componentId: 'composer-destination-choice',
    componentType: 'Button',
    props: {
      children: { value: itemValue('target.accountId') },
      variant: {
        value: choiceVariant(
          matched(
            matchingRecords(
              {
                connectionId: itemValue('target.connectionId'),
                targetId: itemValue('target.targetId'),
              },
              {
                connectionId: stateValue('draft.connectionId'),
                targetId: stateValue('draft.targetId'),
              },
            ),
            literal(true),
            literal(false),
          ),
        ),
      },
    },
    events: {
      press: addDestination(itemValue('target.connectionId'), itemValue('target.targetId'), {
        source: countOf({
          kind: 'filter',
          source: selectedDestinations(),
          rules: [
            { path: 'connectionId', value: itemValue('target.connectionId') },
            { path: 'targetId', value: itemValue('target.targetId') },
          ],
        }),
        operator: 'eq',
        value: literal(0),
      }),
    },
  },
  'composer-selected-destination-choice': {
    componentId: 'composer-selected-destination-choice',
    componentType: 'Button',
    props: {
      children: { value: itemValue('targetId') },
      variant: {
        value: choiceVariant(
          matched(
            matchingRecords(
              { index: repeatedIndex() },
              { index: stateValue('draft.selectedIndex') },
            ),
            literal(true),
            literal(false),
          ),
        ),
      },
    },
    events: { press: selectDestination() },
  },
  'composer-remove-destination': pressBinding(
    'composer-remove-destination',
    'Button',
    removeDestination(),
  ),
  'composer-draft-status': {
    componentId: 'composer-draft-status',
    componentType: 'Badge',
    props: {
      children: { value: composerDraftStatus() },
      color: { value: statusColor(composerDraftStatus(), COMPOSER_STATUS_COLORS) },
    },
  },
  'composer-delete': visibleWhen('composer-delete', draftDeletable()),
  'composer-delete-request': visibleWhen('composer-delete-request', draftDeletionConfirming(false)),
  'composer-delete-confirmation': visibleWhen(
    'composer-delete-confirmation',
    draftDeletionConfirming(true),
  ),
  'composer-delete-draft': pressBinding('composer-delete-draft', 'Button', [
    setState('draft.deleteRequestId', stateValue('draft.id')),
  ]),
  'composer-delete-keep': pressBinding('composer-delete-keep', 'Button', [
    deleteState('draft.deleteRequestId'),
  ]),
  'composer-delete-confirm': pressBinding(
    'composer-delete-confirm',
    'Button',
    deleteConfirmedDraft(),
  ),
  'composer-delete-feedback': textBinding('composer-delete-feedback', draftDeletionFeedback()),
  'composer-media-preview': {
    componentId: 'composer-media-preview',
    componentType: 'View',
    props: { when: { value: hasValue('draft.mediaId') } },
  },
  'composer-media-remove': {
    componentId: 'composer-media-remove',
    componentType: 'View',
    props: { when: { value: hasValue('draft.mediaId') } },
  },
  'composer-media-unavailable': visibleWhen('composer-media-unavailable', {
    kind: 'lookup',
    source: hasValue('content.selected-media'),
    cases: [{ key: true, value: literal(false) }],
    fallback: hasValue('draft.mediaId'),
  }),
  'composer-media-uploader': {
    componentId: 'composer-media-uploader',
    componentType: 'Uploader',
    props: {
      errorText: { value: composerUploadError() },
      actionLabel: {
        value: {
          kind: 'lookup',
          source: hasValue('draft.mediaId'),
          cases: [{ key: true, value: literal('Replace image') }],
          fallback: literal('Upload image'),
        },
      },
      uploadState: {
        value: {
          kind: 'lookup',
          source: eventOperationValue('nodeId'),
          cases: [
            {
              key: 'composer-media-uploader',
              value: {
                kind: 'lookup',
                source: eventOperationValue('status'),
                cases: [{ key: 'loading', value: literal('uploading') }],
                fallback: literal('idle'),
              },
            },
          ],
          fallback: literal('idle'),
        },
      },
    },
    events: { uploadRequest: [...composerUpload()] },
  },
  'composer-choose-media': navigate('composer-choose-media', 'Button', '/library'),
  'composer-remove-media': pressBinding('composer-remove-media', 'Button', [
    deleteState('draft.mediaId'),
    editActiveDestination({ mediaIds: literal([]) }),
    deleteState('content.selected-media'),
    ...autosaveDraft(),
  ]),
  'composer-publish-mode': setSessionValue(
    'composer-publish-mode',
    'SegmentedControl',
    'valueChange',
    'segmentedControl.valueChange',
    'payload.value',
    'publish.mode',
    'later',
  ),
  'composer-publish-mode-field': visibleWhen(
    'composer-publish-mode-field',
    unlessAwaitingApproval(literal(true)),
  ),
  'composer-schedule-field': visibleWhen(
    'composer-schedule-field',
    unlessAwaitingApproval(publishModeIs('later')),
  ),
  'composer-publish-now-action': visibleWhen(
    'composer-publish-now-action',
    unlessAwaitingApproval(publishModeIs('now')),
  ),
  'composer-schedule-action': visibleWhen(
    'composer-schedule-action',
    unlessAwaitingApproval(publishModeIs('later')),
  ),
  'composer-review-action': visibleWhen('composer-review-action', publicationPhaseIs('awaiting')),
  'composer-review-approval': pressBinding('composer-review-approval', 'Button', [
    deleteState('approval.decision'),
    setState('approval.runId', stateValue('publication.runId')),
    setState('approval.activePane', literal('detail')),
    invoke('projects.social.preview.prepare', savedDraftSelection(), {
      result: SLOTS.approvalPreview,
    }),
    navigateTo('/approvals'),
  ]),
  'composer-check-status-action': visibleWhen(
    'composer-check-status-action',
    publicationOutstanding(),
  ),
  'composer-check-status': pressBinding('composer-check-status', 'Button', [
    ...refreshContent(),
    ...readPublicationState(whenAll({ runId: stateValue('publication.runId') })),
  ]),
  'composer-requirements-region': visibleWhen(
    'composer-requirements-region',
    hasText(composerRequirementHint()),
  ),
  'composer-feedback-region': visibleWhen('composer-feedback-region', hasText(composerFeedback())),
  'composer-requirements': textBinding('composer-requirements', composerRequirementHint()),
  'composer-preview-draft': {
    ...pressBinding('composer-preview-draft', 'Button', previewRequest()),
    props: { disabled: { value: unavailable(requestPrerequisites()) } },
  },
  'composer-preview-panel': {
    componentId: 'composer-preview-panel',
    componentType: 'View',
    props: {
      when: { value: currentResponse('preview.key', literal(true), literal(false)) },
    },
  },
  'composer-preview': {
    componentId: 'composer-preview',
    componentType: 'PostCard',
    props: {
      author: {
        value: { kind: 'object', fields: { name: providerLabel(stateValue('preview.provider')) } },
      },
    },
  },
  'composer-preview-text': textBinding(
    'composer-preview-text',
    withFallback(stateValue('preview.text'), ''),
  ),
  'composer-publish-now': {
    ...pressBinding(
      'composer-publish-now',
      'Button',
      publicationRequestEvents('projects.social.publications.publish', 'now'),
    ),
    props: { disabled: { value: publicationUnavailable('now') } },
  },
  'schedule-confirm': {
    ...pressBinding(
      'schedule-confirm',
      'Button',
      publicationRequestEvents('projects.social.publications.schedule', 'later'),
    ),
    props: { disabled: { value: publicationUnavailable('later') } },
  },
  'composer-publication-status': textBinding('composer-publication-status', composerFeedback()),
  'library-compose': navigate('library-compose', 'Button', '/calendar'),
  'analytics-open-audit': navigate('analytics-open-audit', 'Button', '/audit'),
  ...analyticsBindings(),
};

/** Tables that also render as one stacked column on narrow screens. */
const RESPONSIVE_TABLE_IDS = [
  'analytics-metric-table',
  'analytics-not-supported-table',
  'analytics-observation-table',
  'analytics-publications-table',
  'analytics-unavailable-table',
  'analytics-unready-table',
  'analytics-unsupported-table',
  'approvals-table',
  'channels-supported-table',
  'channels-table',
  'content-draft-table',
  'content-post-history-table',
  'history-list',
  'published-list',
  'scheduled-queue',
] as const;

/*** Give every narrow table copy exactly the bindings of its wide table. */
function compactTableBindings(source: ComponentDataBindingRegistry): ComponentDataBindingRegistry {
  return Object.fromEntries(
    Object.entries(source)
      .filter(([id]) => RESPONSIVE_TABLE_IDS.some((candidate) => candidate === id))
      .map(([id, binding]) => [`${id}-compact`, { ...binding, componentId: `${id}-compact` }]),
  );
}

/*** Describe one text column of an Analytics table. */
function analyticsColumn(
  id: string,
  header: string,
  labels?: Readonly<Record<string, string>>,
  minWidth = 140,
) {
  return {
    id,
    header,
    minWidth,
    cell: { kind: 'text' as const, value: id, ...(labels === undefined ? {} : { labels }) },
  };
}

/*** Describe one timestamp column of an Analytics table. */
function analyticsTimeColumn(id: string, header: string) {
  return { id, header, minWidth: 180, cell: { kind: 'dateTime' as const, value: id } };
}

/*** Describe one Analytics table; rows arrive only from host responses. */
function analyticsTable(
  id: string,
  columns: readonly {
    readonly id: string;
    readonly header: string;
    readonly minWidth: number;
    readonly cell: object;
  }[],
  emptyTitle: string,
  rowKey = 'id',
): UiNode {
  return responsiveTable(
    {
      id,
      type: 'DataTable',
      props: { rows: [], rowKey, density: 'compact', emptyTitle, emptyDescription: '', columns },
    },
    'Result',
    columns.map((column) => column.cell),
  );
}

/*** Describe the availability columns shared by capability and observation gaps. */
function analyticsGapColumns() {
  return [
    analyticsColumn('id', 'Metric'),
    analyticsColumn('status', 'Availability', {
      unsupported: 'Unsupported',
      unavailable: 'Unavailable',
    }),
    analyticsColumn('reason', 'Reason', {
      hidden: 'Hidden by the provider',
      'missing-permission': 'Missing permission',
      'not-ready': 'Not ready',
      'provider-unavailable': 'Provider unavailable',
    }),
    analyticsColumn('scopes', 'Missing scopes'),
  ];
}

/*** Create the Analytics selection controls in the order in which they depend on each other. */
function analyticsFilters(): UiNode {
  const select = (id: string, label: string, options: readonly object[] = []): UiNode => ({
    id,
    type: 'Select',
    props: { label, value: '', options },
  });
  return view('analytics-filters', { direction: { base: 'column', md: 'row' }, gap: 's' }, [
    select('analytics-provider-filter', 'Provider', [
      { value: 'facebook-login', label: 'Facebook Pages' },
      { value: 'instagram-login', label: 'Instagram' },
      { value: 'linkedin', label: 'LinkedIn' },
      { value: 'pinterest', label: 'Pinterest' },
    ]),
    select('analytics-account-filter', 'Account'),
    select('analytics-destination-filter', 'Destination'),
    select('analytics-source-filter', 'Measure', [
      { value: 'account', label: 'Account totals' },
      { value: 'publication', label: 'One published post' },
    ]),
  ]);
}

/*** Create the choice of one receipted publication of the selected destination. */
function analyticsPostPicker(): UiNode {
  return view('analytics-post-picker', { gap: 's' }, [
    card('analytics-post-card', [
      sectionHeader('analytics-post', 'Published post'),
      copy('analytics-drafts-status', 'Loading posts…', 'bodySmall'),
      {
        id: 'analytics-draft-filter',
        type: 'Select',
        props: { label: 'Post', value: '', options: [] },
      },
      {
        id: 'analytics-post-record',
        type: 'View',
        props: {},
        repeat: {
          source: withFallback(
            {
              kind: 'filter',
              source: slotValue('projects.social.drafts.list', SLOTS.drafts),
              rules: [{ path: 'id', value: stateValue('analytics.draftId') }],
            },
            [],
          ),
          itemAlias: 'item',
          keyPath: 'id',
          empty: [copy('analytics-post-none', 'Choose a post to see its publications.', 'body')],
        },
        children: [
          analyticsTable(
            'analytics-publications-table',
            [
              analyticsColumn('title', 'Post', undefined, 200),
              analyticsTimeColumn('plannedAt', 'Planned'),
              analyticsColumn('revision', 'Revision'),
              {
                id: 'analyze',
                header: 'Actions',
                minWidth: 120,
                cell: { kind: 'action', actionId: 'analyze', label: 'title', variant: 'ghost' },
              },
            ],
            'No publication of this post was confirmed for this destination',
            'runId',
          ),
        ],
      },
      copy('analytics-post-selected', 'No published post selected.', 'bodySmall'),
    ]),
  ]);
}

/*** Create the provider-native metric choice from the host's capability response. */
function analyticsMetricChoice(): UiNode {
  return card('analytics-metric-choice-card', [
    sectionHeader('analytics-metric-choice', 'Metrics', [
      action('analytics-capabilities-load', 'Check availability', { variant: 'outline' }),
    ]),
    analyticsTable(
      'analytics-metric-table',
      [
        analyticsColumn('id', 'Metric'),
        analyticsColumn('meaning', 'Meaning', undefined, 280),
        analyticsColumn('unit', 'Unit'),
      ],
      'No supported metrics to show',
    ),
    analyticsTable(
      'analytics-unsupported-table',
      analyticsGapColumns(),
      'No metric was declared unsupported',
    ),
    analyticsTable(
      'analytics-unready-table',
      analyticsGapColumns(),
      'No metric was declared unavailable',
    ),
  ]);
}

/*** Create the reporting window and the retrieval action. */
function analyticsWindowCard(): UiNode {
  const date = (id: string, label: string): UiNode => ({
    id,
    type: 'DatePicker',
    props: { label, value: null },
  });
  return card('analytics-window-card', [
    sectionHeader('analytics-window', 'Reporting window'),
    view('analytics-window-dates', { direction: { base: 'column', md: 'row' }, gap: 's' }, [
      date('analytics-window-from', 'From (UTC day)'),
      date('analytics-window-to', 'To (UTC day)'),
    ]),
    copy(
      'analytics-window-note',
      'Lifetime and snapshot metrics ignore this window. Each result lists the window it covers. Results older than one hour are marked stale.',
      'bodySmall',
    ),
    copy('analytics-hint', '', 'bodySmall'),
    action('analytics-load', 'Load analytics', { disabled: true }),
    copy('analytics-status', '', 'bodySmall'),
  ]);
}

/*** Create the retrieved observations and every gap among them. */
function analyticsResults(): UiNode {
  return view('analytics-results', { gap: 'm' }, [
    view('analytics-empty', {}, [
      copy('analytics-empty-copy', 'The provider returned no observations.', 'body'),
    ]),
    {
      id: 'analytics-metrics',
      type: 'View',
      props: { direction: { base: 'column', md: 'row' }, wrap: true, gap: 'm' },
      children: [
        {
          id: 'analytics-metric-card',
          type: 'MetricCard',
          props: { label: '', value: '' },
          repeat: {
            source: analyticsObservations('available'),
            itemAlias: 'item',
            keyPath: 'metric.providerMetricId',
          },
        },
      ],
    },
    card('analytics-observation-card', [
      sectionHeader('analytics-observation', 'Observations'),
      analyticsTable(
        'analytics-observation-table',
        [
          analyticsColumn('id', 'Metric'),
          analyticsColumn('value', 'Value'),
          analyticsColumn('unit', 'Unit'),
          analyticsColumn('basis', 'Basis (blank: not stated)', {
            measured: 'Measured',
            estimated: 'Estimated',
          }),
          analyticsTimeColumn('startedAt', 'Window start'),
          analyticsTimeColumn('endedAt', 'Window end'),
          analyticsTimeColumn('retrievedAt', 'Retrieved'),
          analyticsColumn('freshness', 'Freshness', { fresh: 'Fresh', stale: 'Stale' }),
          analyticsColumn('provider', 'Provider', SOCIAL_PROVIDER_LABELS),
          analyticsColumn('accountId', 'Account'),
          analyticsColumn('targetId', 'Destination'),
          analyticsColumn('contentId', 'Post ID'),
        ],
        'No measured or estimated values are available',
      ),
      analyticsTable(
        'analytics-unavailable-table',
        analyticsGapColumns(),
        'No metric was reported unavailable',
      ),
      analyticsTable(
        'analytics-not-supported-table',
        analyticsGapColumns(),
        'No metric was reported unsupported',
      ),
    ]),
  ]);
}

/*** Create the responsive Analytics workspace; every figure comes from a host observation. */
function analyticsScreen(): ScreenSpec {
  return {
    id: 'analytics',
    name: 'Analytics',
    title: 'Analytics',
    description: 'Provider-native observations for one owned destination or published post.',
    dataLoaders: [
      { capability: apiCapability('projects.social.connections.list'), result: SLOTS.connections },
      { capability: apiCapability('projects.social.drafts.list'), result: SLOTS.drafts },
    ],
    root: moreChildRoot('analytics', { scroll: true, width: 'wide' }, [
      view('analytics-workspace', { gap: 'm', p: 'm' }, [
        view('analytics-heading', { gap: 'xs' }, [
          createHeadingNode('analytics-title', 'Analytics', 1),
          copy('analytics-subtitle', 'Track available social performance measurements.', 'lead'),
        ]),
        card('analytics-filter-card', [analyticsFilters()], { tone: 'subtle' }),
        copy('analytics-connections-status', 'Loading channels…', 'bodySmall'),
        analyticsPostPicker(),
        analyticsMetricChoice(),
        analyticsWindowCard(),
        analyticsResults(),
        copy(
          'analytics-comparison-note',
          'No trend chart or channel ranking is shown: providers report one total per metric and window, and unlike metrics are not comparable.',
          'bodySmall',
        ),
        action('analytics-open-audit', 'Open analytics integration status', { variant: 'outline' }),
      ]),
    ]),
  };
}

/*** Create the Calendar page with the durable publication information that has no dedicated route. */
function calendarScreen(): ScreenSpec {
  return {
    id: 'calendar',
    name: 'Content calendar',
    title: 'Content calendar',
    description: 'Plan, create, approve, and publish content across connected channels.',
    dataLoaders: [
      calendarListInvocation(),
      {
        capability: apiCapability('projects.social.publications.history.list'),
        result: SLOTS.history,
      },
      contentInvocation(),
      {
        capability: apiCapability('projects.social.publications.receipts.list'),
        result: SLOTS.receipts,
      },
    ],
    root: workspaceRoot(
      'calendar',
      workspaceAppBar('calendar-workspace-header', 'Social Media Manager', false, [
        action('calendar-new-post', 'New post', { leadingIcon: ADD_ICON }),
      ]),
      { scroll: true, width: 'wide' },
      [
        view(
          'calendar-dashboard',
          {
            direction: { base: 'column', xl: 'row' },
            gap: 'm',
            p: 'm',
            align: { base: 'stretch', xl: 'flex-start' },
            wrap: { base: 'nowrap', xl: 'wrap' },
            accessibilityLabel: 'Social Media Manager workspace',
          },
          [calendarColumn(), historyColumn()],
        ),
      ],
    ),
  };
}

/*** Create the responsive Content Hub that reads immutable drafts and opens the shared post editor. */
function contentScreen(): ScreenSpec {
  return {
    id: 'content',
    name: 'Content',
    title: 'Content',
    description: 'Review host-owned drafts and edit their exact immutable revisions.',
    dataLoaders: [
      contentInvocation(),
      calendarListInvocation(),
      {
        capability: apiCapability('projects.social.connections.list'),
        result: SLOTS.connections,
      },
      { capability: apiCapability('projects.social.drafts.list'), result: SLOTS.drafts },
      mediaListLoader(),
    ],
    root: workspaceRoot(
      'content',
      workspaceAppBar('content-workspace-header'),
      { scroll: false, width: 'wide' },
      [
        view('content-master-detail', { flex: 1, minHeight: 0 }, [
          view('content-overview-pane', { flex: 1, gap: 'm', p: 'm' }, [
            view(
              'content-heading-row',
              {
                direction: { base: 'column', md: 'row' },
                justify: 'space-between',
                align: { base: 'flex-start', md: 'center' },
                gap: 's',
              },
              [
                view('content-heading-copy', { gap: 'xs' }, [
                  createHeadingNode('content-title', 'Content', 1),
                  copy(
                    'content-subtitle',
                    'Plan, create, and manage your social media posts.',
                    'body',
                  ),
                ]),
                view('content-heading-actions', { direction: 'row', gap: 's', wrap: 'wrap' }, [
                  action('content-new-post', 'New post', { leadingIcon: ADD_ICON }),
                ]),
              ],
            ),
            copy('content-list-feedback', '', 'bodySmall'),
            view('content-awaiting-approval', { gap: 'xs' }, [
              copy(
                'content-awaiting-approval-copy',
                'Some posts are still awaiting approval and will not publish without it.',
                'bodySmall',
              ),
              view('content-awaiting-approval-actions', { direction: 'row' }, [
                action('content-review-approvals', 'Review approvals', {
                  variant: 'outline',
                  size: 's',
                }),
              ]),
            ]),
            card(
              'content-library-card',
              [
                view('content-library-controls', { gap: 's' }, [
                  {
                    id: 'content-status-tabs',
                    type: 'SegmentedControl',
                    props: {
                      value: 'all',
                      items: [
                        { value: 'all', label: 'All' },
                        { value: 'drafts', label: 'Drafts' },
                        { value: 'scheduled', label: 'Scheduled' },
                        { value: 'published', label: 'Published' },
                      ],
                      presentation: 'text',
                    },
                  },
                  {
                    id: 'content-search',
                    type: 'SearchInput',
                    props: {
                      value: '',
                      clearable: true,
                      placeholder: 'Search drafts by exact title',
                    },
                  },
                ]),
                responsiveTable(
                  {
                    id: 'content-draft-table',
                    type: 'DataTable',
                    props: {
                      rows: [],
                      rowKey: 'id',
                      density: 'comfortable',
                      emptyTitle: 'No drafts yet',
                      emptyDescription: 'Create a post to start your first draft.',
                      columns: [
                        {
                          id: 'content',
                          header: 'Content',
                          minWidth: 260,
                          cell: {
                            kind: 'stack',
                            direction: 'row',
                            align: 'center',
                            gap: 's',
                            children: [
                              { kind: 'image', source: 'thumbnail', alt: 'title' },
                              {
                                kind: 'stack',
                                direction: 'column',
                                gap: 'xxs',
                                children: [
                                  { kind: 'text', value: 'title', weight: 'semiBold' },
                                  {
                                    kind: 'text',
                                    value: 'kind',
                                    labels: { draft: 'Draft', publication: 'Publication' },
                                    variant: 'caption',
                                  },
                                ],
                              },
                            ],
                          },
                        },
                        {
                          id: 'channel',
                          header: 'Channel',
                          minWidth: 140,
                          cell: providerIconCell(SOCIAL_PROVIDER_LABELS),
                        },
                        {
                          id: 'plannedAt',
                          header: 'Planned date & time',
                          minWidth: 180,
                          cell: { kind: 'dateTime', value: 'plannedAt' },
                        },
                        {
                          id: 'status',
                          header: 'Status',
                          cell: {
                            kind: 'badge',
                            label: 'status',
                            colors: PUBLICATION_STATUS_COLORS,
                            labels: PUBLICATION_STATUS_LABELS,
                            variant: 'soft',
                          },
                          minWidth: 120,
                        },
                      ],
                    },
                  },
                  'Content',
                  [
                    textLine('title', undefined, true),
                    textLine('provider', SOCIAL_PROVIDER_LABELS),
                    timeLine('plannedAt'),
                    badgeLine('status', PUBLICATION_STATUS_LABELS),
                  ],
                  'thumbnail',
                ),
              ],
              { tone: 'subtle' },
            ),
          ]),
          view('content-editor-pane', { flex: 1, gap: 'm', p: 'm' }, [
            view('content-back-to-list-wide', { align: 'flex-start' }, [
              action('content-back-to-list', 'Back to content', { variant: 'ghost' }),
            ]),
            view('content-composer-pane', { gap: 'm' }, [composerColumn()]),
            publicationDetailsColumn(),
            postPublicationHistory(),
          ]),
        ]),
      ],
    ),
  };
}

/*** Create the compact-only destination for primary routes that remain visible in the desktop sidebar. */
function moreScreen(): ScreenSpec {
  return {
    id: 'more',
    name: 'More',
    title: 'More',
    description: 'Open the remaining Social Media Manager workspace destinations.',
    dataLoaders: [
      calendarListInvocation(),
      {
        capability: apiCapability('projects.social.connections.list'),
        result: SLOTS.connections,
      },
      mediaListLoader(),
    ],
    root: workspaceRoot(
      'more',
      workspaceAppBar('more-workspace-header', 'More', true),
      { scroll: true, width: 'wide' },
      [
        view('more-workspace', { gap: 'm', p: 'm' }, [
          moreOverview(),
          view(
            'more-destinations',
            {
              direction: { base: 'column', lg: 'row' },
              wrap: { base: 'nowrap', lg: 'wrap' },
              gap: 's',
            },
            [
              destinationCard('more-channels', 'Channels', 'Manage connected accounts'),
              destinationCard('more-assets', 'Assets', 'Browse media library'),
              destinationCard('more-analytics', 'Analytics', 'View post performance'),
              destinationCard('more-audit', 'Audit status', 'See what this app has connected'),
              destinationCard('more-automation', 'Advanced automation', 'Unavailable'),
            ],
          ),
        ]),
      ],
    ),
  };
}

/*** Summarize the workspace with its artwork and host-counted figures only. */
function moreOverview(): UiNode {
  return view('more-overview', { gap: 's' }, [
    heroImage('more-hero'),
    view('more-figures', { direction: { base: 'column', sm: 'row' }, gap: 's' }, [
      metric('more-pending-count', 'Pending approval', 'paper-plane-outline'),
      metric('more-channel-count', 'Connected accounts', 'link-outline'),
      metric('more-media-count', 'Media items', 'images-outline'),
    ]),
  ]);
}

/*** Draw the workspace landscape banner. */
function heroImage(id: string): UiNode {
  return {
    id,
    type: 'Image',
    props: {
      alt: '',
      aspectRatio: 4.8,
      fit: 'cover',
      radius: 'l',
      width: '100%',
      source: { mediaId: 'social-manager-hero' },
    },
  };
}

/*** Load the persisted media listing with the same thumbnail enrichment used by refresh actions. */
function mediaListLoader(): NonNullable<ScreenSpec['dataLoaders']>[number] {
  return mediaListInvocation();
}

/*** Describe one media grid sized for its column count; host items arrive through bindings. */
function libraryGrid(id: string, tileSize: number, height: number): UiNode {
  return {
    id,
    type: 'MediaExplorer',
    props: {
      emptyText: 'No media to show.',
      height,
      selectionMode: 'single',
      showMetadata: true,
      thumbnailAspectRatio: 16 / 9,
      tileSize,
    },
  };
}

/*** Describe the single tile that presents the selected asset at a fixed measured size. */
function librarySelectionTile(id: string, size: number): UiNode {
  return {
    id,
    type: 'MediaExplorer',
    props: {
      height: size,
      width: size,
      selectionMode: 'single',
      showMetadata: true,
      thumbnailAspectRatio: 16 / 9,
      tileSize: size,
    },
  };
}

/*** Compose the library heading, upload action, filters, search and media grid. */
function libraryMasterPane(): UiNode {
  return view(
    'library-master-pane',
    { flex: 1, minWidth: 0, p: 'm', accessibilityLabel: 'Media library' },
    [
      card(
        'library-master-card',
        [
          view(
            'library-heading',
            { direction: 'row', align: 'flex-start', justify: 'space-between', gap: 'm' },
            [
              view('library-heading-copy', { gap: 'xs', flex: 1 }, [
                createHeadingNode('library-title', 'Media library', 1),
                view('library-copy-wide', { when: { base: false, md: true } }, [
                  copy('library-copy', 'Browse and manage your media assets for social posts.'),
                ]),
              ]),
              {
                id: 'library-media-uploader',
                type: 'Uploader',
                props: {
                  accept: 'image/*,video/*',
                  actionLabel: 'Upload media',
                  presentation: 'button',
                  type: 'file',
                },
              },
            ],
          ),
          view('library-upload-success', { when: false }, [
            copy('library-upload-success-copy', 'Upload complete.', 'bodySmall'),
          ]),
          view(
            'library-filter-row',
            { direction: { base: 'column', lg: 'row' }, justify: 'space-between', gap: 's' },
            [
              {
                id: 'library-kind-filter',
                type: 'SegmentedControl',
                props: {
                  value: 'all',
                  items: [
                    { value: 'all', label: 'All' },
                    { value: 'image', label: 'Images' },
                    { value: 'video', label: 'Videos' },
                  ],
                },
              },
              view('library-search-field', { flex: { base: 0, lg: 1 }, maxWidth: { lg: 384 } }, [
                {
                  id: 'library-media-search',
                  type: 'SearchInput',
                  props: { clearable: true, placeholder: 'Search by exact file name', value: '' },
                },
              ]),
            ],
          ),
          view('library-grid-wide', { when: { base: false, lg: true } }, [
            libraryGrid('library-media-explorer', 220, 460),
          ]),
          view('library-grid-compact', { when: { base: true, lg: false } }, [
            libraryGrid('library-compact-media-explorer', 140, 300),
          ]),
        ],
        { padding: 's', radius: 'l' },
      ),
      view('library-compact-selection', { pt: 's', when: { base: true, lg: false } }, [
        view('library-compact-content', { when: false }, [
          card('library-compact-card', [
            view('library-compact-row', { direction: 'row', align: 'center', gap: 's' }, [
              librarySelectionTile('library-compact-selected', 148),
              view('library-compact-actions', { flex: 1, gap: 's' }, [
                ...librarySelectionStatusLines('library-compact'),
                ...libraryUsageActions('library-compact'),
                action('library-compact-delete-media', 'Delete', { variant: 'outline' }),
              ]),
            ]),
          ]),
        ]),
      ]),
    ],
  );
}

/*** Report a running or failed detail and preview read for one selected asset. */
function librarySelectionStatusLines(prefix: string): readonly UiNode[] {
  return [
    view(`${prefix}-loading`, { when: false }, [
      copy(`${prefix}-loading-copy`, 'Loading asset details…', 'bodySmall'),
    ]),
    view(`${prefix}-error`, { when: false }, [
      copy(`${prefix}-error-copy`, 'The asset could not be loaded. Select it again.', 'bodySmall'),
    ]),
  ];
}

/*** Compose the wide-layout detail panel; actions exist only while an asset is selected. */
function libraryDetailPane(): UiNode {
  return view(
    'library-detail-pane',
    { flex: 0.4, minWidth: 304, p: 'm', when: { base: false, lg: true } },
    [
      card(
        'library-detail-card',
        [
          view('library-detail-empty', { when: true }, [
            copy('library-detail-empty-copy', 'Select an asset to see its details.'),
          ]),
          view('library-detail-content', { gap: 'm', when: false }, [
            view('library-detail-preview', { align: 'center' }, [
              librarySelectionTile('library-detail-selection', 256),
            ]),
            { id: 'library-detail-metadata', type: 'DescriptionList', props: { items: [] } },
            ...librarySelectionStatusLines('library-detail'),
            ...libraryUsageActions('library'),
            action('library-delete-media', 'Delete', { variant: 'outline' }),
          ]),
        ],
        { tone: 'subtle' },
      ),
    ],
  );
}

/*** Create the dedicated asset screen with its own draft-independent upload binding. */
function libraryScreen(): ScreenSpec {
  return {
    id: 'library',
    name: 'Media library',
    title: 'Media library',
    description: 'Upload, select, preview, and use persisted media through the trusted host.',
    dataLoaders: [mediaListLoader()],
    root: moreChildRoot('library', { scroll: false, width: 'wide' }, [
      view('library-workspace', { direction: { base: 'column', lg: 'row' }, gap: 'm', p: 'm' }, [
        libraryMasterPane(),
        libraryDetailPane(),
      ]),
    ]),
  };
}

/*** Create the approval inbox backed by the host's pending publication approvals. */
function approvalsScreen(): ScreenSpec {
  return {
    id: 'approvals',
    name: 'Approval inbox',
    title: 'Approval inbox',
    description: 'Approve or reject exact publication requests held by the trusted host.',
    dataLoaders: [calendarListInvocation(), contentInvocation()],
    root: workspaceRoot(
      'approvals',
      workspaceAppBar('approvals-workspace-header'),
      { scroll: false, width: 'wide' },
      [
        {
          id: 'approvals-master-detail',
          type: 'MasterDetail',
          props: { activePane: 'master', desktopMode: 'split', masterWidth: 60 },
          children: [approvalInboxPane(), approvalDetailPane()],
        },
      ],
    ),
  };
}

/*** List the requests that still need a decision. */
function approvalInboxPane(): UiNode {
  return view('approvals-master', { gap: 'm', flex: 1, p: 'm' }, [
    view(
      'approvals-heading',
      { direction: 'row', justify: 'space-between', align: 'center', gap: 'm', wrap: 'wrap' },
      [
        view('approvals-heading-copy', { gap: 'xs', flex: 1 }, [
          createHeadingNode('approvals-title', 'Approvals', 1),
          copy('approvals-subtitle', 'Nothing is published until you approve it.'),
        ]),
      ],
    ),
    copy('approvals-feedback', '', 'bodySmall'),
    card(
      'approvals-pending-card',
      [
        sectionHeader('approvals-pending', 'Pending requests'),
        responsiveTable(
          {
            id: 'approvals-table',
            type: 'DataTable',
            props: {
              columns: [
                postPreviewColumn(220),
                {
                  id: 'channel',
                  header: 'Channel',
                  minWidth: 120,
                  cell: providerIconCell(SOCIAL_PROVIDER_LABELS),
                },
                {
                  id: 'scheduled',
                  header: 'Planned date & time',
                  minWidth: 180,
                  cell: { kind: 'dateTime', value: 'plannedAt' },
                },
                {
                  id: 'approval',
                  header: 'Approval',
                  minWidth: 150,
                  cell: {
                    kind: 'badge',
                    label: 'approval',
                    colors: APPROVAL_STATUS_COLORS,
                    labels: APPROVAL_LABELS,
                    variant: 'soft',
                  },
                },
              ],
              emptyDescription:
                'New publication requests appear here after you publish or schedule.',
              emptyTitle: 'Nothing is waiting for approval',
              rowKey: 'id',
            },
          },
          'Post',
          [
            textLine('title', undefined, true),
            textLine('provider', SOCIAL_PROVIDER_LABELS),
            timeLine('plannedAt'),
            badgeLine('approval', APPROVAL_LABELS),
          ],
          'thumbnail',
        ),
      ],
      { tone: 'subtle' },
    ),
  ]);
}

/*** Present the selected pending post and the only two decisions it accepts. */
function approvalDetailPane(): UiNode {
  return view('approvals-detail', { gap: 'm', flex: 1, p: 'm' }, [
    view('approvals-back-compact', { when: { base: true, xl: false } }, [
      action('approvals-back', 'Back to approvals', { variant: 'ghost' }),
    ]),
    sectionHeader('approvals-detail', 'Selected post'),
    card('approvals-identity-card', [approvalMedia(), approvalSummary(), approvalContent()], {
      tone: 'subtle',
    }),
    view('approvals-actions', { direction: 'row', gap: 's', justify: 'flex-end', wrap: 'wrap' }, [
      action('approvals-reject', 'Reject', {
        variant: 'outline',
        color: 'danger',
        leadingIcon: { name: 'close', provider: 'Ionicons' },
      }),
      action('approvals-approve', 'Approve', {
        leadingIcon: { name: 'checkmark', provider: 'Ionicons' },
      }),
    ]),
  ]);
}

/*** Lead the selected request with its pinned media. */
function approvalMedia(): UiNode {
  return {
    id: 'approvals-media-record',
    type: 'View',
    props: {},
    repeat: {
      source: publicationContentRows(withFallback(stateValue('approval.runId'), '')),
      itemAlias: 'item',
      keyPath: 'runId',
    },
    children: [
      view('approvals-media', {}, [
        {
          id: 'approvals-image',
          type: 'Image',
          props: { alt: 'Post media', aspectRatio: 16 / 9, radius: 'm', width: '100%' },
        },
      ]),
    ],
  };
}

/*** Show what the pending run itself states: title, channel, planned time, and decision. */
function approvalSummary(): UiNode {
  return {
    id: 'approvals-record',
    type: 'View',
    props: { gap: 's' },
    repeat: {
      source: selectedApprovalRows(),
      itemAlias: 'item',
      keyPath: 'id',
      empty: [copy('approvals-unselected', 'Select a pending request to review it.', 'bodySmall')],
    },
    children: [view('approvals-summary', { gap: 's' }, publicationSummary('approvals'))],
  };
}

/*** Show the pinned caption, media, destination, and revision of the selected pending run. */
function approvalContent(): UiNode {
  return view('approvals-content-region', {}, [
    {
      id: 'approvals-content',
      type: 'View',
      props: { gap: 's' },
      repeat: {
        source: publicationContentRows(withFallback(stateValue('approval.runId'), '')),
        itemAlias: 'item',
        keyPath: 'runId',
        empty: [
          copy(
            'approvals-content-unavailable',
            'The caption and media of this request are unavailable.',
            'bodySmall',
          ),
        ],
      },
      children: [
        view('approvals-content-fields', { gap: 's' }, [
          field('approvals-caption', 'Caption', [copy('approvals-caption-value', '—')]),
          field('approvals-destination', 'Destination', [
            copy('approvals-destination-value', '—', 'bodySmall'),
          ]),
        ]),
      ],
    },
  ]);
}

/*** Register one bundled vector illustration. */
function illustration(key: string, name: string, width = 96, height = 72) {
  const id = `social-manager-${key}`;
  return {
    id,
    name,
    kind: 'image' as const,
    contentType: 'image/svg+xml',
    source: { kind: 'bundled' as const, path: `assets/images/svg/${id}.svg` },
    metadata: { width, height },
  };
}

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
      light: { primaryColor: '#2563EB', harmony: 'analogous' },
      dark: { primaryColor: '#2563EB', harmony: 'analogous' },
      colors: {
        definitions: { 'studio-violet': '#6D28D9' },
        mapping: {
          light: {
            strategy: 'manual',
            roles: { secondary: { color: 'studio-violet', step: 500 } },
          },
          dark: {
            strategy: 'manual',
            roles: { secondary: { color: 'studio-violet', step: 500 } },
          },
        },
      },
      navigation: {
        light: {
          background: { color: 'studio-violet', step: 800 },
          foreground: { color: 'neutral', step: 50 },
          divider: { color: 'neutral', step: 50, alpha: 0.18 },
          selected: { color: 'studio-violet', step: 400, alpha: 0.75 },
          hover: { color: 'neutral', step: 50, alpha: 0.14 },
          pressed: { color: 'neutral', step: 50, alpha: 0.22 },
          disabled: { color: 'neutral', step: 50, alpha: 0.42 },
          focus: { color: 'studio-violet', step: 100 },
        },
        dark: {
          background: { color: 'studio-violet', step: 900 },
          foreground: { color: 'neutral', step: 50 },
          divider: { color: 'neutral', step: 50, alpha: 0.18 },
          selected: { color: 'studio-violet', step: 400, alpha: 0.75 },
          hover: { color: 'neutral', step: 50, alpha: 0.14 },
          pressed: { color: 'neutral', step: 50, alpha: 0.22 },
          disabled: { color: 'neutral', step: 50, alpha: 0.42 },
          focus: { color: 'studio-violet', step: 100 },
        },
      },
      tokens: {
        spacing: { none: 0, xs: 4, s: 8, m: 16, l: 24, xl: 32, xxl: 48 },
        radii: { none: 0, s: 8, m: 12, l: 24, full: 9999 },
        typography: {
          headings: {
            '1': { size: 32, lineHeight: 40, weight: 'bold' },
            '2': { size: 24, lineHeight: 32, weight: 'bold' },
            '3': { size: 20, lineHeight: 28, weight: 'bold' },
          },
        },
      },
      recipes: {
        components: {
          Button: { color: 'primary', size: 'm', variant: 'solid' },
          Card: { compact: true, padding: 'm', radius: 'l', tone: 'default' },
          Heading: { emphasis: 'default', weight: 'bold' },
          Text: { emphasis: 'default' },
        },
      },
    },
  },
  activeThemeId: 'studio-social',
  activeThemeMode: 'light',
  media: {
    assets: {
      'social-manager-flow-mark': {
        id: 'social-manager-flow-mark',
        name: 'Social Media Manager mark',
        kind: 'image',
        contentType: 'image/svg+xml',
        source: { kind: 'bundled', path: 'assets/images/svg/social-manager-flow-mark.svg' },
        metadata: { width: 32, height: 32 },
      },
      'social-manager-workspace-icon': {
        id: 'social-manager-workspace-icon',
        name: 'Workspace symbol',
        kind: 'image',
        contentType: 'image/svg+xml',
        source: { kind: 'bundled', path: 'assets/images/svg/social-manager-workspace-icon.svg' },
        metadata: { width: 24, height: 24 },
      },
      'social-manager-more-channels-art': illustration(
        'more-channels-art',
        'Channels illustration',
      ),
      'social-manager-more-assets-art': illustration('more-assets-art', 'Assets illustration'),
      'social-manager-more-analytics-art': illustration(
        'more-analytics-art',
        'Analytics illustration',
      ),
      'social-manager-more-audit-art': illustration('more-audit-art', 'Audit illustration'),
      'social-manager-more-automation-art': illustration(
        'more-automation-art',
        'Automation illustration',
      ),
      'social-manager-hero': illustration('hero', 'Workspace landscape', 1200, 300),
      'social-manager-chevron-icon': {
        id: 'social-manager-chevron-icon',
        name: 'Disclosure chevron',
        kind: 'image',
        contentType: 'image/svg+xml',
        source: { kind: 'bundled', path: 'assets/images/svg/social-manager-chevron-icon.svg' },
        metadata: { width: 24, height: 24 },
      },
      'social-manager-sidebar-wave': {
        id: 'social-manager-sidebar-wave',
        name: 'Social Media Manager sidebar waves',
        kind: 'image',
        contentType: 'image/svg+xml',
        source: { kind: 'bundled', path: 'assets/images/svg/social-manager-sidebar-wave.svg' },
        metadata: { width: 280, height: 900 },
      },
    },
  },
  splashScreen: { backgroundColor: '#F7F4FF', dark: { backgroundColor: '#241334' } },
  infra: {
    ...createLocalInfra({
      signInRoute: '/sign-in',
      signUpRoute: '/sign-up',
      signOutRoute: '/sign-in',
      postSignInRoute: '/onboarding',
    }),
    apis: { 'social-manager': createSocialManagerApi() },
  },
  state: { provider: 'legend', persistence: false },
  settings: { localization: { defaultLocale: 'en', locales: ['en'] } },
  navigator: {
    type: 'stack',
    implementation: 'native',
    options: { headerShown: false },
    initialRouteName: '(workspace)',
    routes: [
      { name: 'sign-in', path: '/sign-in', screenId: 'sign-in' },
      {
        name: '(workspace)',
        guards: ['authenticated'],
        navigator: {
          type: 'tabs',
          implementation: 'headless',
          presentation: 'responsive',
          responsive: { compact: 'bottom', medium: 'rail', expanded: 'sidebar' },
          appearance: {
            background: { themeRole: 'navigation.background' },
            foreground: { themeRole: 'navigation.foreground' },
            divider: { themeRole: 'navigation.divider' },
            branding: {
              inline: true,
              logo: { mediaId: 'social-manager-flow-mark' },
              label: 'Social Media Manager',
            },
            sidebarBackground: { mediaId: 'social-manager-sidebar-wave' },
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
              icon: { name: 'calendar-outline', provider: 'Ionicons' },
              screenId: 'calendar',
            },
            {
              name: 'content',
              path: '/content',
              label: 'Content',
              icon: { name: 'layers-outline', provider: 'Ionicons' },
              screenId: 'content',
            },
            {
              name: 'approvals',
              path: '/approvals',
              label: 'Approvals',
              icon: { name: 'shield-checkmark-outline', provider: 'Ionicons' },
              screenId: 'approvals',
            },
            {
              name: 'channels',
              path: '/channels',
              label: 'Channels',
              icon: { name: 'share-social-outline', provider: 'Ionicons' },
              screenId: 'channels',
              primaryNavigation: {
                activeRouteName: 'more',
                visibility: { compact: false, medium: false },
              },
            },
            {
              name: 'library',
              path: '/library',
              label: 'Assets',
              icon: { name: 'image-outline', provider: 'Ionicons' },
              screenId: 'library',
              primaryNavigation: {
                activeRouteName: 'more',
                visibility: { compact: false, medium: false },
              },
            },
            {
              name: 'insights',
              path: '/insights',
              label: 'Analytics',
              icon: { name: 'bar-chart-outline', provider: 'Ionicons' },
              screenId: 'analytics',
              primaryNavigation: {
                activeRouteName: 'more',
                visibility: { compact: false, medium: false },
              },
            },
            {
              name: 'more',
              path: '/more',
              label: 'More',
              icon: { name: 'ellipsis-horizontal', provider: 'Ionicons' },
              screenId: 'more',
              primaryNavigation: { visibility: { expanded: false } },
            },
          ],
        },
      },
      {
        name: 'audit',
        path: '/audit',
        screenId: 'audit',
        stackOptions: { headerShown: false, title: 'Audit' },
      },
      {
        name: 'automation',
        path: '/automation',
        screenId: 'automation',
        stackOptions: { headerShown: false, title: 'Automation' },
      },
      { name: 'sign-up', path: '/sign-up', screenId: 'sign-up' },
      {
        name: 'onboarding',
        path: '/onboarding',
        screenId: 'onboarding',
        guards: ['authenticated'],
      },
    ],
  },
  screens: {
    'sign-in': {
      id: 'sign-in',
      name: 'Sign in',
      title: 'Sign in',
      description: 'Sign in to Social Media Manager.',
      root: {
        id: 'sign-in-root',
        type: 'Screen',
        props: { width: 'narrow', scroll: true },
        children: [
          createHeadingNode('sign-in-title', 'Welcome back', 1),
          {
            id: 'sign-in-form',
            type: 'SignInForm',
            props: {
              identifiers: ['email'],
              identifierLabel: 'Email',
              secretLabel: 'Password',
              submitLabel: 'Sign in',
              signUpLabel: 'Create account',
            },
          },
        ],
      },
    },
    'sign-up': {
      id: 'sign-up',
      name: 'Create account',
      title: 'Create account',
      description: 'Create a Social Media Manager account.',
      root: {
        id: 'sign-up-root',
        type: 'Screen',
        props: { width: 'narrow', scroll: true },
        children: [
          createHeadingNode('sign-up-title', 'Create your account', 1),
          {
            id: 'sign-up-form',
            type: 'SignUpForm',
            props: {
              fields: [
                { name: 'email', label: 'Email', type: 'email', required: true },
                { name: 'password', label: 'Password', type: 'password', required: true },
              ],
              submitLabel: 'Create account',
              signInLabel: 'Sign in',
            },
          },
        ],
      },
    },
    channels: channelsScreen(),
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
      root: workspaceRoot(
        'onboarding',
        workspaceAppBar('onboarding-workspace-header'),
        { scroll: true, width: 'narrow' },
        [
          createHeadingNode('onboarding-title', 'Welcome to Social Media Manager', 1),
          copy(
            'onboarding-copy',
            'Set your local details and optionally connect an account. You can do both later.',
            'body',
          ),
          card('onboarding-workspace', [
            field('workspace-name-field', 'Name', [
              {
                id: 'workspace-name',
                type: 'TextInput',
                props: { placeholder: 'Your name', value: '' },
              },
            ]),
            {
              id: 'workspace-timezone',
              type: 'Select',
              props: {
                label: 'Timezone',
                value: 'Europe/Zurich',
                helperText: 'Kept for this session only. Scheduling uses this timezone.',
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
          ]),
          card('onboarding-accounts', [
            createHeadingNode('onboarding-accounts-title', 'Connect a channel (optional)', 2),
            copy(
              'onboarding-accounts-copy',
              'You sign in with the provider. This app never asks for your password or keys.',
            ),
            ...connectionControls('onboarding', 'onboarding-connect-provider'),
          ]),
          action('onboarding-continue', 'Continue'),
        ],
      ),
    },
    calendar: calendarScreen(),
    content: contentScreen(),
    library: libraryScreen(),
    more: moreScreen(),
    approvals: approvalsScreen(),
    analytics: analyticsScreen(),
    audit: {
      id: 'audit',
      name: 'Audit status',
      title: 'Audit status',
      description: 'Honest portability and integration readiness record.',
      root: moreChildRoot('audit', { scroll: true, width: 'default' }, [
        view('audit-workspace', { gap: 'm', p: 'm' }, [
          view('audit-heading', { gap: 'xs' }, [
            createHeadingNode('audit-title', 'Audit', 1),
            copy('audit-subtitle', 'A clear view of available account capabilities.', 'body'),
          ]),
          view(
            'audit-capability-cards',
            { direction: { base: 'column', lg: 'row' }, gap: 'm', wrap: true },
            [
              card(
                'audit-local-flow',
                [
                  statusLine(
                    'audit-local-flow',
                    'shield-checkmark-outline',
                    'Declared host operations',
                    'primary',
                  ),
                  createHeadingNode('audit-local-title', 'Trusted host workflow', 2),
                  copy(
                    'audit-local-copy',
                    'Drafts, exact approvals, scheduling, receipts, and history are declared as Projects host operations.',
                  ),
                ],
                { flex: 1, minWidth: { base: 0, lg: 320 } },
              ),
              card(
                'audit-provider-gap',
                [
                  statusLine(
                    'audit-provider-gap',
                    'cloud-offline-outline',
                    'Acceptance outstanding',
                    'warning',
                  ),
                  createHeadingNode('audit-provider-title', 'External providers', 2),
                  copy(
                    'audit-provider-copy',
                    'Deterministic local provider fixtures are host-owned. Real-provider acceptance remains outstanding, and no successful publication or metrics are shown locally.',
                  ),
                ],
                { flex: 1, minWidth: { base: 0, lg: 320 } },
              ),
              card(
                'audit-analytics-gap',
                [
                  statusLine('audit-analytics-gap', 'bar-chart-outline', 'Totals only', 'neutral'),
                  createHeadingNode('audit-analytics-title', 'Analytics integration', 2),
                  copy(
                    'audit-analytics-copy',
                    'Analytics reads provider-native totals for one owned destination or published post. No series, cross-channel aggregate or post ranking is published, so none is shown.',
                  ),
                ],
                { flex: 1, minWidth: { base: 0, lg: 320 } },
              ),
              card(
                'audit-flow-gap',
                [
                  statusLine('audit-flow-gap', 'git-network-outline', 'Unavailable', 'neutral'),
                  createHeadingNode('audit-flow-title', 'Advanced automation', 2),
                  copy(
                    'audit-flow-copy',
                    'The FlowCanvas view awaits the published @ankhorage/zora/flow owner API; no node graph is embedded in this template.',
                  ),
                ],
                { flex: 1, minWidth: { base: 0, lg: 320 } },
              ),
            ],
          ),
        ]),
      ]),
    },
    automation: {
      id: 'automation',
      name: 'Automation',
      title: 'Advanced automation',
      description: 'Explicit future Flow integration boundary.',
      root: moreChildRoot('automation', { scroll: true, width: 'default' }, [
        view('automation-workspace', { gap: 'm', p: 'm' }, [
          view('automation-heading', { gap: 'xs' }, [
            createHeadingNode('automation-title', 'Automation', 1),
            copy('automation-subtitle', 'Manual publishing remains available.', 'body'),
          ]),
          card(
            'automation-availability',
            [
              statusLine(
                'automation-availability',
                'git-network-outline',
                'Unavailable',
                'neutral',
              ),
              copy(
                'automation-copy',
                'Automation authoring is unavailable until @ankhorage/zora/flow publishes its public FlowCanvas API. Everyday drafting, review, and scheduling do not require a graph.',
              ),
              action('automation-unavailable', 'FlowCanvas unavailable', { disabled: true }),
            ],
            { tone: 'subtle' },
          ),
        ]),
      ]),
    },
  },
  dataBindings: { ...bindings, ...compactTableBindings(bindings) },
} satisfies AppManifest;
