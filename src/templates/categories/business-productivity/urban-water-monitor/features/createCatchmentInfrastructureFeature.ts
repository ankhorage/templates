import type {
  BindingExpression,
  ComponentDataBindingRegistry,
  ScreenRegistry,
  SerializableValue,
  UiNode,
} from '@ankhorage/contracts';

import type { CatchmentGeometry } from '../types/catchmentGeometry.js';
import createRecordTable from '../laboratory/utils/createRecordTable.js';
import createBgiEffectSection from '../science/createBgiEffectSection.js';
import { createBinding } from '../utils/createBinding.js';
import { createCatchmentOverlays } from '../utils/createCatchmentOverlays.js';
import { createDetailHeader } from '../utils/createDetailHeader.js';
import { createLookup } from '../utils/createLookup.js';
import { createNode } from '../utils/createNode.js';
import { createPage } from '../utils/createPage.js';
import { createSetStateAction } from '../utils/createSetStateAction.js';
import { literal } from '../utils/literal.js';
import { readState } from '../utils/readState.js';

type CatchmentAsset = {
  readonly id: string;
  readonly title: string;
  readonly kind: 'source' | 'pathway' | 'receptor' | 'sampling';
  readonly latitude: number;
  readonly longitude: number;
  readonly description: string;
  readonly camera: SerializableValue;
};

const DEFAULT_ASSET_ID = 'meadow-bgi-inflow';

const CATCHMENT_ASSETS: readonly CatchmentAsset[] = [
  {
    id: 'north-road-runoff',
    title: 'North road runoff',
    kind: 'source',
    latitude: 47.3793,
    longitude: 8.536,
    description: 'Potential source · road runoff. Source attribution remains a hypothesis.',
    camera: {
      requestId: 'north-road-runoff',
      center: { latitude: 47.3793, longitude: 8.536 },
      zoom: 15,
    },
  },
  {
    id: 'library-roof-drain',
    title: 'Library roof drain',
    kind: 'source',
    latitude: 47.3782,
    longitude: 8.5393,
    description: 'Potential source · roof drainage. No pollutant concentration is inferred.',
    camera: {
      requestId: 'library-roof-drain',
      center: { latitude: 47.3782, longitude: 8.5393 },
      zoom: 15,
    },
  },
  {
    id: 'west-drainage-link',
    title: 'West drainage link',
    kind: 'pathway',
    latitude: 47.3774,
    longitude: 8.541,
    description: 'Documented pathway context · drainage network connection.',
    camera: {
      requestId: 'west-drainage-link',
      center: { latitude: 47.3774, longitude: 8.541 },
      zoom: 15,
    },
  },
  {
    id: 'riverside-outfall',
    title: 'Riverside outfall',
    kind: 'pathway',
    latitude: 47.3764,
    longitude: 8.5431,
    description: 'Outfall context · potential route to the river during runoff events.',
    camera: {
      requestId: 'riverside-outfall',
      center: { latitude: 47.3764, longitude: 8.5431 },
      zoom: 15,
    },
  },
  {
    id: 'meadow-bgi-inflow',
    title: 'Meadow BGI inflow',
    kind: 'sampling',
    latitude: 47.3757,
    longitude: 8.5447,
    description: 'Paired sampling location · inflow to the planted swale.',
    camera: {
      requestId: 'meadow-bgi-inflow',
      center: { latitude: 47.3757, longitude: 8.5447 },
      zoom: 16,
    },
  },
  {
    id: 'meadow-bgi-outflow',
    title: 'Meadow BGI outflow',
    kind: 'sampling',
    latitude: 47.3752,
    longitude: 8.5456,
    description: 'Paired sampling location · outflow from the planted swale.',
    camera: {
      requestId: 'meadow-bgi-outflow',
      center: { latitude: 47.3752, longitude: 8.5456 },
      zoom: 16,
    },
  },
  {
    id: 'limmat-receptor',
    title: 'Limmat surface-water receptor',
    kind: 'receptor',
    latitude: 47.3747,
    longitude: 8.5471,
    description: 'Potential receptor · surface water. Exposure is not measured here.',
    camera: {
      requestId: 'limmat-receptor',
      center: { latitude: 47.3747, longitude: 8.5471 },
      zoom: 15,
    },
  },
  {
    id: 'alluvial-groundwater',
    title: 'Alluvial groundwater receptor',
    kind: 'receptor',
    latitude: 47.3749,
    longitude: 8.5428,
    description: 'Potential receptor · groundwater. Infiltration may displace flow here.',
    camera: {
      requestId: 'alluvial-groundwater',
      center: { latitude: 47.3749, longitude: 8.5428 },
      zoom: 15,
    },
  },
];

const GEOMETRY_ROLE_LABELS = {
  catchment: 'Catchment',
  drainage: 'Drainage path',
  infrastructure: 'Infrastructure',
} as const;

const GEOMETRY_EVIDENCE_LABELS = {
  recorded: 'Recorded geometry',
  modelled: 'Modelled estimate, not a measurement',
} as const;

const CATCHMENT_CAMERA = {
  center: { latitude: 47.3768, longitude: 8.5421 },
  zoom: 13.5,
  bearing: 0,
  pitch: 0,
};

const DEFAULT_CAMERA_TARGET: SerializableValue = {
  requestId: DEFAULT_ASSET_ID,
  center: { latitude: 47.3757, longitude: 8.5447 },
  zoom: 16,
};

/***
 * Build feature-local catchment, asset and BGI sampling screens for later manifest composition.
 *
 * The composing host supplies the available geometries; without any, only point markers are drawn.
 */
export function createCatchmentInfrastructureFeature(
  geometries: readonly CatchmentGeometry[] = [],
): {
  readonly screens: ScreenRegistry;
  readonly bindings: ComponentDataBindingRegistry;
  readonly routes: readonly {
    readonly name: string;
    readonly path: string;
    readonly screenId: string;
  }[];
} {
  const detailHeader = createDetailHeader(
    'catchment-infrastructure-detail',
    'Meadow catchment evidence',
    '/catchments',
  );
  const bgi = createBgiEffectSection();
  const bgiSamples = createRecordTable(
    'catchment-bgi-samples-table',
    { resource: 'sample', slot: 'uwmBgi.samples' },
    ['id', 'qr_code', 'interval_start', 'interval_end'],
  );
  const bgiBioassays = createRecordTable(
    'catchment-bgi-bioassays-table',
    { resource: 'bioassay_result', slot: 'uwmBgi.bioassays' },
    [
      'id',
      'sample_id',
      'assay_name',
      'effect_endpoint',
      'value_state',
      'value',
      'unit',
      'uncertainty',
      'uncertainty_basis',
      'method',
      'quality_status',
    ],
  );
  return {
    screens: {
      'catchment-infrastructure': createCatchmentScreen(geometries),
      'catchment-infrastructure-detail': createDetailScreen(detailHeader.node, [
        bgiSamples.node,
        bgiBioassays.node,
        ...bgi.nodes,
      ]),
    },
    bindings: {
      ...detailHeader.bindings,
      ...bgi.bindings,
      ...bgiSamples.bindings,
      ...bgiBioassays.bindings,
      ...createCatchmentBindings(),
    },
    routes: [
      {
        name: 'catchments',
        path: '/catchments',
        screenId: 'catchment-infrastructure',
      },
      {
        name: 'catchment-infrastructure-detail',
        path: '/catchments/meadow',
        screenId: 'catchment-infrastructure-detail',
      },
    ],
  };
}

/*** Compose the catchment overview with markers, supplied overlays and a caller-owned asset card. */
function createCatchmentScreen(geometries: readonly CatchmentGeometry[]) {
  return createPage(
    {
      id: 'catchment-infrastructure',
      title: 'Catchment & infrastructure',
      description: 'Potential sources, pathways, receptors and paired BGI sampling context.',
    },
    [
      createNode('Heading', 'catchment-title', {
        text: 'Catchment & infrastructure',
        level: 1,
      }),
      createNode('Text', 'catchment-intro', {
        text: 'Map markers show documented site context. They do not establish source attribution, transport, exposure or pollutant removal.',
        variant: 'bodySmall',
        emphasis: 'muted',
      }),
      createNode('Map', 'catchment-map', {
        camera: CATCHMENT_CAMERA,
        markers: CATCHMENT_ASSETS.map(toMarker),
        ...createCatchmentOverlays(geometries),
        selectedMarkerId: DEFAULT_ASSET_ID,
        showSelectedSummary: false,
        height: 360,
        accessibilityLabel:
          'Catchment assets, potential sources, pathways, receptors and paired sampling locations.',
      }),
      createNode('Card', 'catchment-selected-asset', {
        title: 'Meadow BGI inflow',
        eyebrow: 'Paired sampling location',
        description:
          'Paired with Meadow BGI outflow. No comparison is calculated until compatible units and aligned flow and time coverage are verified.',
        tone: 'subtle',
      }),
      createNode('DescriptionList', 'catchment-pathways', {
        dividers: true,
        items: [
          { id: 'sources', label: 'Potential sources', value: 'Road runoff; roof drainage' },
          {
            id: 'pathways',
            label: 'Potential pathways',
            value: 'Drainage link; outfall; combined sewer overflow; treatment',
          },
          {
            id: 'receptors',
            label: 'Potential receptors',
            value: 'Limmat surface water; alluvial groundwater',
          },
        ],
      }),
      createGeometryLegend(geometries),
      createNode('Text', 'catchment-modelled-note', {
        text: 'Modelled geometry and scenarios are estimates. They stay labelled as modelled and separate from observations and measurements.',
        variant: 'caption',
        emphasis: 'muted',
      }),
    ],
  );
}

/*** List every drawn geometry with its evidence class, or state that none is available. */
function createGeometryLegend(geometries: readonly CatchmentGeometry[]) {
  if (geometries.length === 0) {
    return createNode('Card', 'catchment-geometry-status', {
      title: 'No geometry available',
      description:
        'No catchment, drainage or infrastructure geometry is recorded for this context, so only point markers are shown.',
      tone: 'outline',
    });
  }
  return createNode('DescriptionList', 'catchment-geometry-status', {
    dividers: true,
    items: geometries.map(({ id, name, role, evidence }) => ({
      id,
      label: name,
      value: `${GEOMETRY_ROLE_LABELS[role]} · ${GEOMETRY_EVIDENCE_LABELS[evidence]}`,
    })),
  });
}

/*** Compose the BGI comparison detail without calculating a removal claim from incomplete evidence. */
function createDetailScreen(
  header: ReturnType<typeof createDetailHeader>['node'],
  science: readonly UiNode[],
) {
  return {
    ...createPage(
      {
        id: 'catchment-infrastructure-detail',
        title: 'Meadow catchment evidence',
        description: 'Measurement and intervention context for paired BGI sampling.',
      },
      [
        header,
        createNode('Card', 'catchment-intervention-context', {
          title: 'Planted swale intervention',
          eyebrow: 'Intervention context',
          description:
            'A blue-green infrastructure asset receiving road and roof runoff. The context does not prove treatment performance.',
        }),
        createNode('DescriptionList', 'catchment-paired-plan', {
          dividers: true,
          items: [
            { id: 'inflow', label: 'Influent', value: 'Meadow BGI inflow location' },
            { id: 'outflow', label: 'Effluent', value: 'Meadow BGI outflow location' },
            {
              id: 'coverage',
              label: 'Required alignment',
              value: 'Same analyte, valid units, flow basis and overlapping time coverage',
            },
            {
              id: 'status',
              label: 'Comparison status',
              value: 'Not calculated until the required alignment is recorded',
            },
          ],
        }),
        createNode('LineChart', 'catchment-alignment-chart', {
          data: [],
          height: 180,
          xAxisLabel: 'Sampling time',
          yAxisLabel: 'No comparable concentration or load recorded',
        }),
        createNode('Text', 'catchment-alignment-chart-note', {
          text: 'No values are plotted. This is not a concentration, load, removal or efficacy result.',
          variant: 'caption',
          emphasis: 'muted',
        }),
        createNode('Card', 'catchment-groundwater-caution', {
          title: 'Groundwater displacement remains possible',
          description:
            'Infiltration can redirect water and contaminants toward groundwater. It must not be presented as pollutant removal without valid paired evidence and receptor context.',
          tone: 'outline',
        }),
        ...science,
      ],
    ),
    dataLoaders: [
      { capability: 'api.urban-water-monitor.sample.list' as const, result: 'uwmBgi.samples' },
      {
        capability: 'api.urban-water-monitor.bioassay_result.list' as const,
        result: 'uwmBgi.bioassays',
      },
    ],
  };
}

/*** Bind selected marker state, its caller-owned detail card and the released reactive camera target. */
function createCatchmentBindings(): ComponentDataBindingRegistry {
  return {
    'catchment-map': {
      componentId: 'catchment-map',
      componentType: 'Map',
      props: {
        selectedMarkerId: { value: selectedAsset('id', DEFAULT_ASSET_ID) },
        cameraTarget: { value: selectedAsset('camera', DEFAULT_CAMERA_TARGET) },
      },
      events: {
        markerPress: [
          createSetStateAction('catchment.selectedAssetId', {
            capability: 'map.markerPress',
            path: 'payload.id',
          }),
        ],
      },
    },
    ...createBinding('catchment-selected-asset', 'Card', {
      props: {
        title: selectedAsset('title', 'Select a map marker'),
        eyebrow: selectedAsset('kind', 'sampling'),
        description: selectedAsset('description', 'No asset is selected.'),
      },
    }),
  };
}

/*** Resolve one selected asset field from feature-local state with a deterministic fallback. */
function selectedAsset<K extends keyof CatchmentAsset>(
  field: K,
  fallback: CatchmentAsset[K],
): BindingExpression {
  return createLookup(
    readState('catchment.selectedAssetId', DEFAULT_ASSET_ID),
    CATCHMENT_ASSETS.map((asset) => [asset.id, literal(asset[field])] as const),
    fallback,
  );
}

/*** Convert a catchment asset into the published serializable Map marker contract. */
function toMarker(asset: CatchmentAsset): SerializableValue {
  return {
    id: asset.id,
    latitude: asset.latitude,
    longitude: asset.longitude,
    title: asset.title,
    description: asset.description,
  };
}
