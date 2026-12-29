import type { BindingExpression, ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';

import { createBinding } from '../utils/createBinding.js';
import { createControl } from '../utils/createControl.js';
import { createLookup } from '../utils/createLookup.js';
import { createNavigateAction } from '../utils/createNavigateAction.js';
import { createNode } from '../utils/createNode.js';
import { createPage } from '../utils/createPage.js';
import { createPressAction } from '../utils/createPressAction.js';
import { createSetStateAction } from '../utils/createSetStateAction.js';
import { literal } from '../utils/literal.js';
import { readState } from '../utils/readState.js';

const RETRIEVE = 'api.urban-water-monitor.projects.uwm.radar.retrieve';
const RECORD = 'api.urban-water-monitor.projects.uwm.radar.record';
const LOCATIONS = 'api.urban-water-monitor.location.list';
const DATASETS = 'api.urban-water-monitor.source_dataset.list';

/*** Read one result field from the actual spatially sampled radar host response. */
function sample(path: string): BindingExpression {
  return { capability: 'context.radarObservation', path };
}

/*** Read only visible, verified source datasets for explicit radar recording. */
function radarDatasets(): BindingExpression {
  return {
    kind: 'project',
    source: {
      kind: 'filter',
      source: { capability: DATASETS, result: 'uwmRadar.datasets', path: 'data' },
      rules: [
        { path: 'provider', value: literal('meteoswiss') },
        { path: 'source_id', value: literal('ch.meteoschweiz.ogd-radar-precip') },
      ],
    },
    fields: { value: 'id', label: 'name' },
    fallbacks: { label: ['id'] },
  };
}

/*** Build a controlled UTC time field with its label. */
function timeField(
  name: 'timeStart' | 'timeEnd',
  label: string,
): {
  readonly nodes: readonly UiNode[];
  readonly bindings: ComponentDataBindingRegistry;
} {
  const id = `radar-${name}`;
  return {
    nodes: [
      createNode('Text', `${id}-label`, { text: label, variant: 'bodySmall' }),
      createNode('TextInput', id, { placeholder: 'YYYY-MM-DDTHH:mm:ssZ', value: '' }),
    ],
    bindings: createBinding(id, 'TextInput', {
      props: { value: readState(`radar.${name}`, '') },
      events: {
        changeText: [
          createSetStateAction(`radar.${name}`, {
            capability: 'textInput.changeText',
            path: 'payload.value',
          }),
        ],
      },
    }),
  };
}

/*** Compose the selected visible monitoring location, product and bounded UTC request. */
function requestFields(): BindingExpression {
  return {
    kind: 'object',
    fields: {
      locationId: readState('radar.locationId', ''),
      product: readState('radar.product', 'precip'),
      timeStart: readState('radar.timeStart', ''),
      timeEnd: readState('radar.timeEnd', ''),
    },
  };
}

/*** Report the last radar action, including the host's distinct availability and coverage errors. */
function operationStatus(nodeId: string, capability: string, success: string): BindingExpression {
  const operation = (path: string): BindingExpression => ({
    capability: 'runtime.eventOperation',
    path,
  });
  return {
    kind: 'lookup',
    source: operation('nodeId'),
    cases: [
      {
        key: nodeId,
        value: {
          kind: 'lookup',
          source: operation('capability'),
          cases: [
            {
              key: capability,
              value: {
                kind: 'lookup',
                source: operation('status'),
                cases: [
                  { key: 'loading', value: literal('Working with official radar data…') },
                  { key: 'success', value: literal(success) },
                  {
                    key: 'error',
                    value: createLookup(
                      operation('errorCode'),
                      [
                        [
                          'location_outside_radar_coverage',
                          literal('This location is outside radar coverage.'),
                        ],
                        ['radar_unavailable', literal('The radar service is unavailable.')],
                        [
                          'radar_assets_unavailable',
                          literal('No radar asset is available for this product and UTC window.'),
                        ],
                        [
                          'radar_discovery_unavailable',
                          literal('Radar discovery failed; no reading was returned.'),
                        ],
                        ['forbidden', literal('Permission denied for this radar operation.')],
                        [
                          'radar_source_dataset_mismatch',
                          literal(
                            'The selected source dataset does not identify the official radar collection.',
                          ),
                        ],
                        [
                          'radar_record_incomplete',
                          literal(
                            'Recording stopped after a partial write. Review stored observations before retrying.',
                          ),
                        ],
                      ],
                      'Radar request failed. No reading or write is assumed.',
                    ),
                  },
                ],
                fallback: literal(''),
              },
            },
          ],
          fallback: literal(''),
        },
      },
    ],
    fallback: literal(''),
  };
}

/*** Show a sampled cell with its status, original unit, grid, provenance and quality. */
function reading(): UiNode {
  return {
    ...createNode('View', 'radar-reading', { gap: 'xs', py: 's' }, [
      createNode('Text', 'radar-reading-value', { text: '', weight: 'semiBold' }),
      createNode('Text', 'radar-reading-interval', { text: '', variant: 'caption' }),
      createNode('Text', 'radar-reading-grid', { text: '', variant: 'caption' }),
      createNode('Text', 'radar-reading-provenance', { text: '', variant: 'caption' }),
      createNode('Text', 'radar-reading-quality', {
        text: 'Provider quality indicators, when available:',
        variant: 'caption',
      }),
      {
        ...createNode('Text', 'radar-quality-entry', { text: '', variant: 'caption' }),
        repeat: { source: sample('quality'), itemAlias: 'radarQuality' },
      },
    ]),
    repeat: {
      source: { capability: RETRIEVE, result: 'uwmRadar.readings', path: 'data.observations' },
      itemAlias: 'radarObservation',
      empty: [
        createNode('Text', 'radar-reading-empty', {
          text: 'No sampled radar reading is available for this window.',
        }),
      ],
    },
  };
}

/*** Provide actual radar samples and an explicit, separately authorized recording action. */
export function createRadarFeature(): {
  readonly screens: { readonly radar: ReturnType<typeof createPage> };
  readonly bindings: ComponentDataBindingRegistry;
  readonly routes: readonly {
    readonly name: string;
    readonly path: string;
    readonly expoRouterPath: string;
    readonly screenId: string;
  }[];
} {
  const start = timeField('timeStart', 'UTC window start');
  const end = timeField('timeEnd', 'UTC window end');
  const location = createControl({
    type: 'Select',
    id: 'radar-location',
    path: 'radar.locationId',
    initial: '',
    props: { label: 'Authorized monitoring location', options: [], searchable: true },
  });
  const product = createControl({
    type: 'Select',
    id: 'radar-product',
    path: 'radar.product',
    initial: 'precip',
    props: {
      label: 'Radar product',
      options: [
        { value: 'precip', label: 'Precipitation rate' },
        { value: 'combiprecip', label: 'Combined precipitation' },
      ],
    },
  });
  const dataset = createControl({
    type: 'Select',
    id: 'radar-dataset',
    path: 'radar.sourceDatasetId',
    initial: '',
    props: { label: 'Verified source dataset for recording', options: [], searchable: true },
  });
  const retrieve = createPressAction({
    type: 'Button',
    id: 'radar-retrieve',
    props: { children: 'Retrieve radar readings', variant: 'solid' },
    actions: [
      {
        target: {
          capability: RETRIEVE,
          input: { body: requestFields() },
          result: 'uwmRadar.readings',
        },
      },
    ],
  });
  const record = createPressAction({
    type: 'Button',
    id: 'radar-record',
    props: { children: 'Record these radar readings', variant: 'outline' },
    actions: [
      {
        target: {
          capability: RECORD,
          input: {
            body: {
              kind: 'object',
              fields: {
                locationId: readState('radar.locationId', ''),
                product: readState('radar.product', 'precip'),
                timeStart: readState('radar.timeStart', ''),
                timeEnd: readState('radar.timeEnd', ''),
                sourceDatasetId: readState('radar.sourceDatasetId', ''),
              },
            },
          },
          result: 'uwmRadar.recorded',
        },
      },
    ],
  });
  const back = createPressAction({
    type: 'Button',
    id: 'radar-back',
    props: { children: 'Back to map and sites', variant: 'ghost' },
    actions: [createNavigateAction('/map')],
  });
  return {
    screens: {
      radar: {
        ...createPage(
          {
            id: 'radar',
            title: 'Radar precipitation',
            description: 'Official precipitation sampled at a monitoring location.',
          },
          [
            createNode('Heading', 'radar-title', { text: 'Radar precipitation', level: 1 }),
            createNode('Text', 'radar-note', {
              text: 'Select a visible monitoring location and a UTC window of at most 24 hours. Readings are sampled from official radar assets at that location. Rainfall alone does not establish overflow or pollution.',
            }),
            location.node,
            product.node,
            ...start.nodes,
            ...end.nodes,
            retrieve.node,
            createNode('Text', 'radar-status', {
              text: 'Choose a location and retrieve readings.',
              variant: 'bodySmall',
            }),
            reading(),
            dataset.node,
            record.node,
            createNode('Text', 'radar-record-status', {
              text: 'Recording requires a verified source dataset and write permission.',
              variant: 'caption',
            }),
            back.node,
          ],
        ),
        dataLoaders: [
          { capability: LOCATIONS, result: 'uwmRadar.locations' },
          { capability: DATASETS, result: 'uwmRadar.datasets' },
        ],
      },
    },
    routes: [{ name: 'radar', path: '/map/radar', expoRouterPath: 'map/radar', screenId: 'radar' }],
    bindings: {
      ...location.bindings,
      ...product.bindings,
      ...dataset.bindings,
      ...start.bindings,
      ...end.bindings,
      ...retrieve.bindings,
      ...record.bindings,
      ...back.bindings,
      'radar-location': {
        componentId: 'radar-location',
        componentType: 'Select',
        props: {
          value: { value: readState('radar.locationId', '') },
          options: {
            value: {
              kind: 'project',
              source: { capability: LOCATIONS, result: 'uwmRadar.locations', path: 'data' },
              fields: { value: 'id', label: 'name' },
            },
          },
        },
        events: location.bindings['radar-location']?.events,
      },
      'radar-dataset': {
        componentId: 'radar-dataset',
        componentType: 'Select',
        props: {
          value: { value: readState('radar.sourceDatasetId', '') },
          options: { value: radarDatasets() },
        },
        events: dataset.bindings['radar-dataset']?.events,
      },
      ...Object.fromEntries(
        [
          [
            'radar-reading-interval',
            ['product', 'interval.start', 'interval.end', 'accumulationMinutes'],
          ],
          [
            'radar-reading-grid',
            [
              'sample.location.latitude',
              'sample.location.longitude',
              'sample.row',
              'sample.column',
              'grid.crs',
              'grid.xScaleMeters',
              'grid.yScaleMeters',
            ],
          ],
          [
            'radar-reading-provenance',
            [
              'source.provider',
              'source.attribution',
              'source.license',
              'asset.id',
              'asset.checksum',
            ],
          ],
        ].map(([id, paths]) => [
          id,
          {
            componentId: id,
            componentType: 'Text',
            props: {
              text: {
                value: {
                  kind: 'string',
                  parts: (paths as string[]).flatMap((path) => [
                    literal(`${path}: `),
                    sample(path),
                    literal('  '),
                  ]),
                },
              },
            },
          },
        ]),
      ),
      ...createBinding('radar-reading-value', 'Text', {
        props: {
          text: {
            kind: 'string',
            parts: [
              sample('sample.value.status'),
              literal(': '),
              createLookup(
                sample('sample.value.status'),
                [
                  ['measured', sample('sample.value.value')],
                  ['zero', sample('sample.value.value')],
                ],
                '—',
              ),
              literal(' '),
              sample('unit'),
              literal(' · raw: '),
              {
                kind: 'fallback',
                value: sample('sample.value.raw'),
                fallback: literal('—'),
              },
            ],
          },
        },
      }),
      ...createBinding('radar-quality-entry', 'Text', {
        props: {
          text: {
            kind: 'string',
            parts: [
              { capability: 'context.radarQuality', path: 'name' },
              literal(': '),
              { capability: 'context.radarQuality', path: 'value' },
            ],
          },
        },
      }),
      'radar-status': {
        componentId: 'radar-status',
        componentType: 'Text',
        props: {
          text: {
            value: operationStatus(
              'radar-retrieve',
              RETRIEVE,
              'Official radar samples retrieved for this location.',
            ),
          },
        },
      },
      'radar-record-status': {
        componentId: 'radar-record-status',
        componentType: 'Text',
        props: {
          text: {
            value: operationStatus(
              'radar-record',
              RECORD,
              'Radar observations recorded by the service.',
            ),
          },
        },
      },
    },
  };
}
