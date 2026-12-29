import type { EventBinding, UiNode } from '@ankhorage/contracts';

import { createHeadingNode } from '../../../../internal/createHeadingNode.js';
import { createNavigateBinding } from '../../../../internal/createNavigateBinding.js';
import { createTextNode } from '../../../../internal/createTextNode.js';
import { INTEROPERABILITY_MAPPING } from './constants/interoperability.js';
import type { DataExchangeFeature, RecordSection, ScreenPart } from './types/dataExchange.js';
import createExportForm from './utils/createExportForm.js';
import createFileDownloads from './utils/createFileDownloads.js';
import createMetadataExchange from './utils/createMetadataExchange.js';
import createRecordSection from './utils/createRecordSection.js';
import createSharingForm from './utils/createSharingForm.js';
import createVersionForm from './utils/createVersionForm.js';

/***
 * Create the screens, routes and bindings for datasets, recorded values, file transfer, CSV/XLSX
 * export and sharing. They call the database API of `createUrbanWaterMonitorDatabase` and the
 * published trusted host operations, which the downstream Projects host composes into that API.
 */
export default function createDataExchangeFeature(): DataExchangeFeature {
  const screens = [
    createSourcesScreen(),
    createValuesScreen(),
    createExportScreen(),
    createSharingScreen(),
    createMetadataScreen(),
  ];

  return {
    screens: Object.fromEntries(screens.map(({ screen }) => [screen.id, screen])),
    routes: PAGES.map(({ screenId, path }) => ({
      name: screenId,
      path,
      ...(path === '/data' ? {} : { expoRouterPath: path.slice(1) }),
      screenId,
    })),
    dataBindings: Object.assign({}, ...screens.map(({ dataBindings }) => dataBindings)),
  };
}

const PAGES = [
  { screenId: 'data-sources', path: '/data', title: 'Datasets' },
  { screenId: 'data-values', path: '/data/values', title: 'Values' },
  { screenId: 'data-export', path: '/data/export', title: 'Export' },
  { screenId: 'data-sharing', path: '/data/sharing', title: 'Sharing' },
  { screenId: 'data-metadata', path: '/data/metadata', title: 'Metadata' },
] as const;

/*** Create the source datasets, their preserved file versions and the form that adds one. */
function createSourcesScreen() {
  const sources = createRecordSection('data-source-datasets', 'Source datasets', 'source_dataset');
  const versions = createRecordSection('data-versions', 'Dataset versions', 'dataset_version');

  return createPage(
    'data-sources',
    'Source datasets and versions, with provider, license and retrieval time.',
    [sources, versions],
    [createVersionForm(sources, versions)],
  );
}

/*** Create the normalized value view with quality flags and sampling intervals and conditions. */
function createValuesScreen() {
  return createPage(
    'data-values',
    'Values as recorded. A non-detect or unknown value has no number. quality_status is the status at ingestion; the latest quality review replaces it.',
    [
      createRecordSection(
        'data-observations',
        'Environmental observations',
        'environmental_observation',
      ),
      createRecordSection('data-lab-results', 'Laboratory results', 'lab_result'),
      createRecordSection('data-bioassays', 'Bioassay results', 'bioassay_result'),
      createRecordSection('data-reviews', 'Quality reviews', 'qa_review'),
      createRecordSection('data-samples', 'Samples and sampling intervals', 'sample'),
      createRecordSection('data-retrievals', 'Passive sampler conditions', 'retrieval'),
    ],
  );
}

/*** Create the record export, the file downloads and the standard exchange mapping. */
function createExportScreen() {
  const files = createRecordSection('data-files', 'Registered files', 'dataset_version');
  const published = createRecordSection(
    'data-public-files',
    'Published files',
    'published_dataset',
  );
  const mapping: ScreenPart = {
    nodes: [
      createHeadingNode('data-interoperability-title', 'WaterML 2.0 and SensorThings', 2),
      createTextNode(
        'data-interoperability-note',
        'Field mapping for an external converter. No WaterML file is written and no SensorThings server is provided.',
        'bodySmall',
      ),
      createMappingTable(),
    ],
    dataBindings: {},
  };

  return createPage(
    'data-export',
    'CSV and XLSX exports of scientific records, and unchanged downloads of preserved files.',
    [files, published],
    [createExportForm(), createFileDownloads([files, published]), mapping],
  );
}

/*** Create the share and publication view with creation, revocation and withdrawal. */
function createSharingScreen() {
  const versions = createRecordSection('data-share-versions', 'Versions', 'dataset_version');
  const shares = createRecordSection('data-shares', 'Private shares', 'dataset_share');
  const published = createRecordSection(
    'data-published',
    'Published datasets',
    'published_dataset',
  );

  return createPage(
    'data-sharing',
    'Datasets are private unless listed as published. A share records project and role; the host access policy decides who may read and download.',
    [
      versions,
      withRemoval(shares, 'dataset_share', 'Revoke share', 'project_ref'),
      withRemoval(published, 'published_dataset', 'Withdraw', 'title'),
    ],
    [createSharingForm({ versions, shares, published })],
  );
}

/*** Create the scoped scientific metadata inspection within Data exchange. */
function createMetadataScreen() {
  const datasets = createRecordSection('metadata-datasets', 'Available datasets', 'source_dataset');
  const sites = createRecordSection('metadata-sites', 'Available sites', 'location');
  return createPage(
    'data-metadata',
    'Inspect the published, profile-versioned scientific metadata exchange.',
    [datasets, sites],
    [createMetadataExchange(datasets, sites)],
  );
}

/*** Compose one feature screen with navigation, introduction, record sections and extra content. */
function createPage(
  screenId: (typeof PAGES)[number]['screenId'],
  introduction: string,
  sections: readonly RecordSection[],
  parts: readonly ScreenPart[] = [],
) {
  const page = PAGES.find((candidate) => candidate.screenId === screenId) ?? PAGES[0];
  const links = PAGES.filter((candidate) => candidate.screenId !== screenId).map((target) => ({
    id: `${screenId}-to-${target.screenId}`,
    target,
  }));
  const navigation: UiNode = {
    id: `${screenId}-navigation`,
    type: 'View',
    props: { direction: 'row', wrap: 'wrap', gap: 's' },
    children: links.map(({ id, target }) => ({
      id,
      type: 'Button',
      props: { children: target.title, variant: 'outline', size: 's' },
    })),
  };

  return {
    screen: {
      id: screenId,
      name: page.title,
      title: page.title,
      description: introduction,
      dataLoaders: sections.map(({ loader }) => loader),
      root: {
        id: `${screenId}-root`,
        type: 'Screen',
        props: { width: 'wide', scroll: true },
        children: [
          createHeadingNode(`${screenId}-title`, page.title, 1),
          navigation,
          createTextNode(`${screenId}-introduction`, introduction, 'lead'),
          ...sections.flatMap(({ nodes }) => nodes),
          ...parts.flatMap(({ nodes }) => nodes),
        ],
      },
    },
    dataBindings: Object.assign(
      {},
      ...links.map(({ id, target }) => ({
        [id]: createNavigateBinding(id, 'Button', target.path),
      })),
      ...sections.map(({ dataBindings }) => dataBindings),
      ...parts.map(({ dataBindings }) => dataBindings),
    ),
  };
}

/***
 * Add a row action that deletes the record and reloads the list from the server. The button shows
 * the given record field, which names what is removed.
 */
function withRemoval(
  section: RecordSection,
  resource: 'dataset_share' | 'published_dataset',
  header: string,
  labelField: string,
): RecordSection {
  const remove: EventBinding = {
    target: {
      capability: `api.urban-water-monitor.${resource}.delete`,
      input: {
        params: {
          kind: 'object',
          fields: { id: { capability: 'dataTable.action', path: 'payload.rowId' } },
        },
      },
    },
  };
  const column = {
    id: 'remove',
    header,
    cell: { kind: 'action', actionId: 'remove', label: labelField },
    minWidth: 160,
  };

  return {
    loader: section.loader,
    nodes: section.nodes.map((node) =>
      node.type === 'DataTable'
        ? {
            ...node,
            props: {
              ...node.props,
              columns: [...(Array.isArray(node.props?.columns) ? node.props.columns : []), column],
            },
          }
        : node,
    ),
    dataBindings: Object.fromEntries(
      Object.entries(section.dataBindings).map(([id, binding]) => [
        id,
        binding.componentType === 'DataTable'
          ? { ...binding, events: { action: [remove, { target: section.loader }] } }
          : binding,
      ]),
    ),
  };
}

/*** Create the static WaterML 2.0 and SensorThings field mapping table. */
function createMappingTable(): UiNode {
  return {
    id: 'data-interoperability',
    type: 'DataTable',
    props: {
      rows: INTEROPERABILITY_MAPPING.map((row) => ({ ...row })),
      rowKey: 'id',
      density: 'compact',
      columns: [
        { id: 'id', header: 'Field', cell: { kind: 'text', value: 'id' }, minWidth: 180 },
        {
          id: 'waterml2',
          header: 'WaterML 2.0',
          cell: { kind: 'text', value: 'waterml2' },
          minWidth: 220,
        },
        {
          id: 'sensorThings',
          header: 'SensorThings',
          cell: { kind: 'text', value: 'sensorThings' },
          minWidth: 220,
        },
      ],
    },
  };
}
