import type { BindingExpression, EventBinding } from '@ankhorage/contracts';

import { AUDIENCE_ROLES } from '../constants/values.js';
import type { RecordSection, ScreenPart } from '../types/dataExchange.js';
import { createControl } from './createControl.js';
import { createNode } from './createNode.js';
import createOperationError from './createOperationError.js';
import createPresenceCheck from './createPresenceCheck.js';
import { createPressAction } from './createPressAction.js';
import createRecordPicker from './createRecordPicker.js';
import { createSetStateAction } from './createSetStateAction.js';
import createTextField from './createTextField.js';
import { literal } from './literal.js';
import { readState } from './readState.js';

/** Fields a publication copies unchanged from the chosen version. */
const COPIED_FIELDS = [
  'provider',
  'license',
  'version',
  'representation',
  'file_name',
  'uri',
  'checksum',
] as const;

/***
 * Share or explicitly publish one chosen dataset version through the declared inserts. A
 * publication copies origin, license, version and file reference from that version; record ids,
 * times and actors are left to the host.
 */
export default function createSharingForm(input: {
  readonly versions: RecordSection;
  readonly shares: RecordSection;
  readonly published: RecordSection;
}): ScreenPart {
  const version = createRecordPicker({
    id: 'data-sharing-version',
    section: input.versions,
    path: 'dataExchange.shared',
    labelField: 'file_name',
  });
  const project = createTextField('data-share-project', 'dataExchange.project', 'Project');
  const role = createControl({
    type: 'Select',
    id: 'data-share-role',
    path: 'dataExchange.role',
    initial: AUDIENCE_ROLES[0],
    props: {
      label: 'Role',
      options: AUDIENCE_ROLES.map((value) => ({ value, label: value.replaceAll('_', ' ') })),
    },
  });
  const title = createTextField('data-publish-title', 'dataExchange.title', 'Public title');
  const share = createPressAction({
    type: 'Button',
    id: 'data-share-create',
    props: { children: 'Share this version', variant: 'solid' },
    actions: createShareActions(input.shares),
  });
  const publish = createPressAction({
    type: 'Button',
    id: 'data-publish-create',
    props: { children: 'Publish this version', variant: 'outline' },
    actions: createPublishActions(input.published),
  });
  const failure = createOperationError('data-sharing-failure');

  return {
    nodes: [
      createNode('Heading', 'data-sharing-new', { text: 'Share or publish a version', level: 2 }),
      createNode('Text', 'data-sharing-requirements', {
        text: 'Sharing needs a chosen version and a project; publishing needs a chosen version with provider and license, and a title.',
        variant: 'bodySmall',
      }),
      ...version.nodes,
      ...project.nodes,
      role.node,
      share.node,
      ...title.nodes,
      createNode('Text', 'data-publish-note', {
        text: 'Publishing is explicit: it adds a public copy of the version details with its provider and license.',
        variant: 'bodySmall',
      }),
      publish.node,
      ...failure.nodes,
    ],
    dataBindings: {
      ...version.dataBindings,
      ...project.dataBindings,
      ...role.bindings,
      ...share.bindings,
      ...title.dataBindings,
      ...publish.bindings,
      ...failure.dataBindings,
    },
  };
}

/*** Read one field of the chosen version. */
function chosen(field: string): BindingExpression {
  return { capability: 'state.urbanWater', path: `dataExchange.shared.${field}` };
}

/*** Insert a share for the chosen version and reload the shares from the server. */
function createShareActions(shares: RecordSection): readonly EventBinding[] {
  const project = readState('dataExchange.project', '');
  const create = 'api.urban-water-monitor.dataset_share.create';
  return [
    {
      when: createReadiness([chosen('id'), project]),
      target: {
        capability: create,
        input: {
          body: {
            kind: 'object',
            fields: {
              dataset_version_id: chosen('id'),
              project_ref: project,
              audience_role: readState('dataExchange.role', AUDIENCE_ROLES[0]),
            },
          },
        },
        result: 'dataExchange.newShare',
      },
    },
    {
      ...createSetStateAction('dataExchange.project', literal('')),
      when: {
        source: { capability: create, result: 'dataExchange.newShare' },
        operator: 'exists',
      },
    },
    { target: shares.loader },
  ];
}

/*** Insert a public copy of the chosen version and reload the publications from the server. */
function createPublishActions(published: RecordSection): readonly EventBinding[] {
  const title = readState('dataExchange.title', '');
  const create = 'api.urban-water-monitor.published_dataset.create';
  return [
    {
      when: createReadiness([chosen('id'), chosen('provider'), chosen('license'), title]),
      target: {
        capability: create,
        input: {
          body: {
            kind: 'object',
            fields: {
              dataset_version_id: chosen('id'),
              title,
              ...Object.fromEntries(COPIED_FIELDS.map((field) => [field, chosen(field)])),
            },
          },
        },
        result: 'dataExchange.newPublication',
      },
    },
    {
      ...createSetStateAction('dataExchange.title', literal('')),
      when: {
        source: { capability: create, result: 'dataExchange.newPublication' },
        operator: 'exists',
      },
    },
    { target: published.loader },
  ];
}

/*** Run an insert only when every required text is present. */
function createReadiness(values: readonly BindingExpression[]): NonNullable<EventBinding['when']> {
  return { source: createPresenceCheck(values), operator: 'eq', value: literal(true) };
}
