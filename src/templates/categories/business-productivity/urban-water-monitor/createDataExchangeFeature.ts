import type { ComponentDataBinding, EventBinding, UiNode } from '@ankhorage/contracts';

import { createHeadingNode } from '../../../../internal/createHeadingNode.js';
import { createNavigateBinding } from '../../../../internal/createNavigateBinding.js';
import { createTextNode } from '../../../../internal/createTextNode.js';
import { INTEROPERABILITY_MAPPING } from './constants/interoperability.js';
import type { DataExchangeFeature, RecordSection } from './types/dataExchange.js';
import createRecordSection from './utils/createRecordSection.js';

/***
 * Create the screens, routes and bindings for datasets, normalized values, raw file downloads and
 * sharing. The app composes them next to the database from `createUrbanWaterMonitorDatabase`.
 */
export default function createDataExchangeFeature(): DataExchangeFeature {
  const screens = [
    createSourcesScreen(),
    createValuesScreen(),
    createExportScreen(),
    createSharingScreen(),
  ];

  return {
    screens: Object.fromEntries(screens.map(({ screen }) => [screen.id, screen])),
    routes: PAGES.map(({ screenId, path }) => ({ name: screenId, path, screenId })),
    dataBindings: Object.assign({}, ...screens.map(({ dataBindings }) => dataBindings)),
  };
}

const PAGES = [
  { screenId: 'data-sources', path: '/data', title: 'Datasets' },
  { screenId: 'data-values', path: '/data/values', title: 'Values' },
  { screenId: 'data-export', path: '/data/export', title: 'Export' },
  { screenId: 'data-sharing', path: '/data/sharing', title: 'Sharing' },
] as const;

/*** Create the source dataset and preserved file version view. */
function createSourcesScreen() {
  return createPage(
    'data-sources',
    'Source datasets and versions, with provider, license and retrieval time.',
    [
      createRecordSection('data-source-datasets', 'Source datasets', 'source_dataset'),
      createRecordSection('data-versions', 'Dataset versions', 'dataset_version'),
    ],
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

/*** Create the raw and normalized file downloads and the standard exchange mapping. */
function createExportScreen() {
  const files = createRecordSection('data-files', 'Files', 'dataset_version');
  const capability = files.loader.capability;
  const item = 'context.datasetFile';

  return createPage(
    'data-export',
    'Downloads return the preserved file unchanged. This app does not generate CSV or XLSX files; those formats can be downloaded only when such a file was registered. The declared API returns the normalized records as JSON with every field.',
    [files],
    [
      createHeadingNode('data-downloads-title', 'Downloads', 2),
      {
        id: 'data-downloads',
        type: 'View',
        props: { gap: 's', accessibilityLabel: 'Dataset file downloads' },
        repeat: {
          source: { capability, result: files.loader.result, path: 'data' },
          itemAlias: 'datasetFile',
          empty: [createTextNode('data-downloads-empty', 'No file to download.', 'bodySmall')],
        },
        children: [
          createTextNode('data-download-details', '', 'bodySmall'),
          { id: 'data-download-link', type: 'Link', props: { href: '', download: true } },
        ],
      },
      createHeadingNode('data-interoperability-title', 'WaterML 2.0 and SensorThings', 2),
      createTextNode(
        'data-interoperability-note',
        'Field mapping for an external converter. No WaterML file is written and no SensorThings server is provided.',
        'bodySmall',
      ),
      createMappingTable(),
    ],
    {
      'data-download-details': {
        componentId: 'data-download-details',
        componentType: 'Text',
        props: {
          text: {
            value: {
              kind: 'string',
              parts: [
                { capability: item, path: 'representation' },
                { kind: 'literal', value: ' · version ' },
                { capability: item, path: 'version' },
                { kind: 'literal', value: ' · license ' },
                { capability: item, path: 'license' },
                { kind: 'literal', value: ' · checksum ' },
                { capability: item, path: 'checksum' },
              ],
            },
          },
        },
      },
      'data-download-link': {
        componentId: 'data-download-link',
        componentType: 'Link',
        props: {
          children: { value: { capability: item, path: 'file_name' } },
          href: { value: { capability: item, path: 'uri' } },
        },
      },
    },
  );
}

/*** Create the share and publication view with revocation and withdrawal. */
function createSharingScreen() {
  const shares = createRecordSection('data-shares', 'Private shares', 'dataset_share');
  const published = createRecordSection(
    'data-published',
    'Published datasets',
    'published_dataset',
  );

  return createPage(
    'data-sharing',
    'Datasets are private unless listed as published. A share records project and role for the host access policy and grants nothing by itself. File access is enforced by whoever serves the file address.',
    [
      withRemoval(shares, 'dataset_share', 'Revoke share', 'project_ref'),
      withRemoval(published, 'published_dataset', 'Withdraw', 'title'),
    ],
    [
      createTextNode(
        'data-sharing-unavailable',
        'Sharing and publishing a new dataset are not available here yet: the app cannot create record identifiers.',
        'bodySmall',
      ),
      createDisabledButton('data-share-create', 'Share a dataset version'),
      createDisabledButton('data-publish-create', 'Publish a dataset version'),
    ],
  );
}

/*** Compose one feature screen with navigation, introduction, record sections and extra content. */
function createPage(
  screenId: (typeof PAGES)[number]['screenId'],
  introduction: string,
  sections: readonly RecordSection[],
  extra: readonly UiNode[] = [],
  extraBindings: Readonly<Record<string, ComponentDataBinding>> = {},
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
          ...extra,
        ],
      },
    },
    dataBindings: Object.assign(
      {},
      ...links.map(({ id, target }) => ({
        [id]: createNavigateBinding(id, 'Button', target.path),
      })),
      ...sections.map(({ dataBindings }) => dataBindings),
      extraBindings,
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

/*** Create an action that stays visible, disabled and unbound. */
function createDisabledButton(id: string, label: string): UiNode {
  return { id, type: 'Button', props: { children: label, variant: 'outline', disabled: true } };
}
