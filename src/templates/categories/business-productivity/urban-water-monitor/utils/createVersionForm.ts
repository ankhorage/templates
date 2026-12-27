import type { BindingExpression, EventBinding } from '@ankhorage/contracts';

import { DATASET_REPRESENTATIONS, DATA_EXCHANGE_UPLOAD } from '../constants/dataExchange.js';
import type { RecordSection, ScreenPart } from '../types/dataExchange.js';
import { createBinding } from './createBinding.js';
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

const UPLOAD = 'api.urban-water-monitor.projects.uwm.files.upload';
const CREATE = 'api.urban-water-monitor.dataset_version.create';

/***
 * Upload one file through the authorized host and register it as a new version of a source
 * dataset. Provider, license and source address come from that dataset, the reference, checksum and
 * media type from the upload; record id, receipt time and actor are left to the host.
 */
export default function createVersionForm(
  sources: RecordSection,
  versions: RecordSection,
): ScreenPart {
  const source = createRecordPicker({
    id: 'data-version-source',
    section: sources,
    path: 'dataExchange.source',
    labelField: 'name',
  });
  const representation = createControl({
    type: 'SegmentedControl',
    id: 'data-version-representation',
    path: 'dataExchange.versionRepresentation',
    initial: 'raw',
    props: { items: DATASET_REPRESENTATIONS.map((item) => ({ ...item })) },
  });
  const fields = [
    createTextField('data-version-label', 'dataExchange.version', 'Version'),
    createTextField(
      'data-version-retrieved',
      'dataExchange.retrievedAt',
      'Retrieved at (ISO 8601; empty uses the source dataset)',
    ),
    createTextField('data-version-method', 'dataExchange.method', 'Method (optional)'),
  ];
  const submit = createPressAction({
    type: 'Button',
    id: 'data-version-create',
    props: { children: 'Create dataset version', variant: 'solid' },
    actions: createVersionActions(versions),
  });
  const failure = createOperationError('data-version-failure');

  return {
    nodes: [
      createNode('Heading', 'data-version-title', { text: 'Add a dataset version', level: 2 }),
      createNode('Text', 'data-version-note', {
        text: 'Choose the source dataset and upload its file (at most 10 MiB). A version is created once a source dataset with a license is chosen, a file is stored and a version and retrieval time are known.',
        variant: 'bodySmall',
      }),
      ...source.nodes,
      createNode('Uploader', 'data-version-file', {
        type: 'file',
        label: 'File',
        accept: DATA_EXCHANGE_UPLOAD.accept,
        maxSizeBytes: DATA_EXCHANGE_UPLOAD.maxSizeBytes,
      }),
      createNode('Text', 'data-version-uploaded', { text: '', variant: 'bodySmall' }),
      representation.node,
      ...fields.flatMap(({ nodes }) => nodes),
      submit.node,
      ...failure.nodes,
    ],
    dataBindings: Object.assign(
      {},
      source.dataBindings,
      representation.bindings,
      ...fields.map(({ dataBindings }) => dataBindings),
      createBinding('data-version-file', 'Uploader', {
        events: { valueChange: createUploadActions() },
      }),
      createBinding('data-version-uploaded', 'Text', {
        props: {
          text: {
            kind: 'string',
            parts: [literal('Stored file: '), readState('dataExchange.file.checksum', 'none')],
          },
        },
      }),
      submit.bindings,
      failure.dataBindings,
    ),
  };
}

/*** Upload a newly picked file and keep the stored reference only when the host accepted it. */
function createUploadActions(): readonly EventBinding[] {
  const picked: BindingExpression = { capability: 'uploader.valueChange', path: 'payload.value' };
  const stored: BindingExpression = {
    capability: UPLOAD,
    result: 'dataExchange.upload',
    path: 'data',
  };
  return [
    createSetStateAction('dataExchange.file', literal({})),
    {
      when: {
        source: { capability: 'uploader.valueChange', path: 'payload.value.uri' },
        operator: 'exists',
      },
      target: { capability: UPLOAD, input: { body: picked }, result: 'dataExchange.upload' },
    },
    { ...createSetStateAction('dataExchange.file', stored), when: exists(stored) },
  ];
}

/*** Insert the version, then clear the used file and reload the list from the server. */
function createVersionActions(versions: RecordSection): readonly EventBinding[] {
  const chosen = (field: string): BindingExpression => ({
    capability: 'state.urbanWater',
    path: `dataExchange.source.${field}`,
  });
  const stored = (field: string): BindingExpression => ({
    capability: 'state.urbanWater',
    path: `dataExchange.file.${field}`,
  });
  const retrievedAt: BindingExpression = {
    kind: 'lookup',
    source: readState('dataExchange.retrievedAt', ''),
    cases: [{ key: '', value: chosen('retrieved_at') }],
    fallback: readState('dataExchange.retrievedAt', ''),
  };
  const version = readState('dataExchange.version', '');
  const created: BindingExpression = { capability: CREATE, result: 'dataExchange.newVersion' };

  return [
    {
      when: {
        source: createPresenceCheck([
          chosen('id'),
          chosen('license'),
          stored('uri'),
          { kind: 'transform', value: version, transforms: ['trim'] },
          retrievedAt,
        ]),
        operator: 'eq',
        value: literal(true),
      },
      target: {
        capability: CREATE,
        input: {
          body: {
            kind: 'object',
            fields: {
              source_dataset_id: chosen('id'),
              provider: chosen('provider'),
              license: chosen('license'),
              source_url: chosen('url'),
              version,
              representation: readState('dataExchange.versionRepresentation', 'raw'),
              retrieved_at: retrievedAt,
              // Absent until typed, so that no method is invented.
              method: { capability: 'state.urbanWater', path: 'dataExchange.method' },
              uri: stored('uri'),
              checksum: stored('checksum'),
              media_type: stored('media_type'),
              file_name: {
                kind: 'fallback',
                value: stored('file_name'),
                fallback: stored('checksum'),
              },
            },
          },
        },
        result: 'dataExchange.newVersion',
      },
    },
    { ...createSetStateAction('dataExchange.file', literal({})), when: exists(created) },
    { ...createSetStateAction('dataExchange.version', literal('')), when: exists(created) },
    { ...createSetStateAction('dataExchange.retrievedAt', literal('')), when: exists(created) },
    {
      target: {
        capability: 'state.delete',
        input: { path: literal('urbanWater.dataExchange.method') },
      },
      when: exists(created),
    },
    { target: versions.loader },
  ];
}

/*** Run an action only when an earlier operation returned a result. */
function exists(source: BindingExpression): NonNullable<EventBinding['when']> {
  return { source, operator: 'exists' };
}
