import type { BindingExpression, UiNode } from '@ankhorage/contracts';

import { UWM_SCIENTIFIC_EXCHANGE_PROFILE } from '../constants/scientificExchangeProfile.js';
import type { RecordSection, ScreenPart } from '../types/dataExchange.js';
import { createBinding } from './createBinding.js';
import { createNode } from './createNode.js';
import createOperationError from './createOperationError.js';
import createRecordTable from './createRecordTable.js';
import createRecordPicker from './createRecordPicker.js';
import { createSetStateAction } from './createSetStateAction.js';
import createMetadataImport from './createMetadataImport.js';
import createTextField from './createTextField.js';
import { literal } from './literal.js';
import { readState } from './readState.js';

const EXCHANGE = 'api.urban-water-monitor.projects.uwm.scientific-metadata.exchange' as const;
const CATEGORIES = [
  { id: 'what', title: 'What', resources: ['scientific_variable', 'variable_identifier'] },
  {
    id: 'where',
    title: 'Where',
    resources: ['location', 'site_identifier', 'site_context', 'source_dataset_site'],
  },
  {
    id: 'how',
    title: 'How',
    resources: [
      'scientific_method',
      'laboratory',
      'sensor_device',
      'sensor_deployment',
      'sensor_service',
      'sensor_quality_period',
    ],
  },
  {
    id: 'log',
    title: 'Log',
    resources: ['environmental_observation', 'lab_result', 'bioassay_result', 'model_estimate'],
  },
  {
    id: 'find_it',
    title: 'Find it',
    resources: [
      'source_dataset',
      'dataset_version',
      'scientific_contact',
      'source_dataset_contact',
      'published_dataset',
      'qa_review',
    ],
  },
] as const;

/*** Create a caller-scoped metadata inspection from the published host envelope. */
export default function createMetadataExchange(
  dataset: RecordSection,
  site: RecordSection,
): ScreenPart {
  const datasetPicker = createRecordPicker({
    id: 'metadata-dataset',
    section: dataset,
    path: 'metadata.dataset',
    labelField: 'name',
  });
  const sitePicker = createRecordPicker({
    id: 'metadata-site',
    section: site,
    path: 'metadata.site',
    labelField: 'name',
  });
  const start = createTextField('metadata-start', 'metadata.start', 'Start time (ISO 8601)');
  const end = createTextField('metadata-end', 'metadata.end', 'End time (ISO 8601)');
  const request = {
    profile: literal(UWM_SCIENTIFIC_EXCHANGE_PROFILE.id),
    version: literal(UWM_SCIENTIFIC_EXCHANGE_PROFILE.version),
    dataset_id: readState('metadata.dataset.id', ''),
    site_id: readState('metadata.site.id', ''),
    time_start: readState('metadata.start', ''),
    time_end: readState('metadata.end', ''),
  };
  const inspect = createNode('Button', 'metadata-inspect', {
    children: 'Inspect scientific metadata',
    variant: 'solid',
  });
  const validation: BindingExpression = {
    capability: EXCHANGE,
    result: 'metadata.exchange',
    path: 'data.validation.fields',
  };
  const validationTable: UiNode = {
    id: 'metadata-validation',
    type: 'DataTable',
    props: {
      rows: [],
      rowKey: 'id',
      density: 'compact',
      columns: [
        { id: 'id', header: 'Metadata', cell: { kind: 'text', value: 'id' }, minWidth: 240 },
        {
          id: 'requirement',
          header: 'Requirement',
          cell: { kind: 'text', value: 'requirement' },
          minWidth: 140,
        },
        {
          id: 'status',
          header: 'Owner validation',
          cell: { kind: 'text', value: 'status' },
          minWidth: 150,
        },
        { id: 'source', header: 'Source', cell: { kind: 'text', value: 'source' }, minWidth: 140 },
      ],
    },
  };
  const categories = CATEGORIES.map(({ id, title }) => {
    const alias = `metadata-${id}-entry`;
    const entry: BindingExpression = { capability: `context.${alias}` };
    return {
      node: {
        ...createNode('View', `metadata-${id}`, { gap: 's' }, [
          createNode('Text', `metadata-${id}-resource`, { text: '' }),
          createNode('Text', `metadata-${id}-status`, { text: '' }),
          createNode('Text', `metadata-${id}-count`, { text: '' }),
        ]),
        repeat: {
          source: {
            capability: EXCHANGE,
            result: 'metadata.exchange',
            path: `data.categories.${id}`,
          },
          itemAlias: alias,
          keyPath: 'resource',
          empty: [
            createNode('Text', `metadata-${id}-empty`, { text: 'No category result available.' }),
          ],
        },
      },
      bindings: {
        ...createBinding(`metadata-${id}-resource`, 'Text', {
          props: {
            text: {
              kind: 'string',
              parts: [literal(`${title}: `), { ...entry, path: 'resource' }],
            },
          },
        }),
        ...createBinding(`metadata-${id}-status`, 'Text', {
          props: {
            text: {
              kind: 'string',
              parts: [literal('Availability: '), { ...entry, path: 'status' }],
            },
          },
        }),
        ...createBinding(`metadata-${id}-count`, 'Text', {
          props: {
            text: {
              kind: 'string',
              parts: [
                literal('Linked records: '),
                {
                  kind: 'transform',
                  value: { ...entry, path: 'records' },
                  transforms: ['length', 'string'],
                },
              ],
            },
          },
        }),
      },
    };
  });
  const recordTables = CATEGORIES.flatMap(({ id, resources }) =>
    resources.map((resource, index) => ({
      id: `metadata-records-${resource}`,
      node: createRecordTable(`metadata-records-${resource}`, resource),
      rows: {
        capability: EXCHANGE,
        result: 'metadata.exchange',
        path: `data.categories.${id}.${index}.records`,
      } as BindingExpression,
    })),
  );
  const failure = createOperationError('metadata-error');
  const metadataImport = createMetadataImport();
  return {
    nodes: [
      createNode('Heading', 'metadata-scope-title', { text: 'Scientific metadata', level: 2 }),
      createNode('Text', 'metadata-profile', {
        text: `UWM scientific metadata ${UWM_SCIENTIFIC_EXCHANGE_PROFILE.version} · DOI ${UWM_SCIENTIFIC_EXCHANGE_PROFILE.publishedDraft.doi}`,
      }),
      createNode('Text', 'metadata-scope-note', {
        text: 'Choose an authorized dataset and site and a bounded time interval. Results reflect only records visible to you. Unavailable and partial resources remain explicit.',
      }),
      ...datasetPicker.nodes,
      ...sitePicker.nodes,
      ...start.nodes,
      ...end.nodes,
      inspect,
      createNode('Heading', 'metadata-validation-title', {
        text: 'Completeness from owner validation',
        level: 2,
      }),
      validationTable,
      ...CATEGORIES.flatMap(({ id, title }, index) => [
        createNode('Heading', `metadata-${id}-title`, { text: title, level: 2 }),
        categories[index]!.node,
      ]),
      createNode('Heading', 'metadata-records-title', {
        text: 'Linked scientific records',
        level: 2,
      }),
      ...recordTables.map(({ node }) => node),
      ...metadataImport.nodes,
      ...failure.nodes,
    ],
    dataBindings: {
      ...datasetPicker.dataBindings,
      ...sitePicker.dataBindings,
      ...start.dataBindings,
      ...end.dataBindings,
      ...createBinding('metadata-inspect', 'Button', {
        events: {
          press: [
            { target: { capability: EXCHANGE, input: request, result: 'metadata.exchange' } },
          ],
        },
      }),
      ...createBinding('metadata-validation', 'DataTable', {
        props: { rows: { kind: 'fallback', value: validation, fallback: literal([]) } },
      }),
      ...Object.assign({}, ...categories.map(({ bindings }) => bindings)),
      ...Object.assign(
        {},
        ...recordTables.map(({ id, rows }) =>
          createBinding(id, 'DataTable', {
            props: { rows: { kind: 'fallback', value: rows, fallback: literal([]) } },
          }),
        ),
      ),
      ...failure.dataBindings,
      ...metadataImport.dataBindings,
    },
  };
}
