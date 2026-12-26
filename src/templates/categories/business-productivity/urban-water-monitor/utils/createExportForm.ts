import type { BindingExpression } from '@ankhorage/contracts';

import {
  DATA_EXCHANGE_EXPORT_RESOURCES,
  DATASET_REPRESENTATIONS,
} from '../constants/dataExchange.js';
import type { ScreenPart } from '../types/dataExchange.js';
import createPreparedLink from './createPreparedLink.js';
import { createControl } from './createControl.js';
import { createNode } from './createNode.js';
import createOperationError from './createOperationError.js';
import { createPressAction } from './createPressAction.js';
import { createSetStateAction } from './createSetStateAction.js';
import { readState } from './readState.js';

const EXPORT = 'api.urban-water-monitor.projects.uwm.science.export';

/*** Request a CSV or XLSX export of the records the signed-in caller may see. */
export default function createExportForm(): ScreenPart {
  const resource = createControl({
    type: 'Select',
    id: 'data-export-resource',
    path: 'dataExchange.resource',
    initial: DATA_EXCHANGE_EXPORT_RESOURCES[0].value,
    props: {
      label: 'Records',
      options: DATA_EXCHANGE_EXPORT_RESOURCES.map((option) => ({ ...option })),
    },
  });
  const representation = createControl({
    type: 'SegmentedControl',
    id: 'data-export-representation',
    path: 'dataExchange.representation',
    initial: 'raw',
    props: { items: DATASET_REPRESENTATIONS.map((item) => ({ ...item })) },
  });
  const format = createControl({
    type: 'SegmentedControl',
    id: 'data-export-format',
    path: 'dataExchange.format',
    initial: 'csv',
    props: {
      items: [
        { value: 'csv', label: 'CSV' },
        { value: 'xlsx', label: 'XLSX' },
      ],
    },
  });
  const selection = {
    resource: readState('dataExchange.resource', DATA_EXCHANGE_EXPORT_RESOURCES[0].value),
    representation: readState('dataExchange.representation', 'raw'),
    format: readState('dataExchange.format', 'csv'),
  };
  const name: BindingExpression = {
    kind: 'string',
    parts: [
      selection.resource,
      { kind: 'literal', value: ' · ' },
      selection.representation,
      { kind: 'literal', value: ' · ' },
      selection.format,
    ],
  };
  const prepare = createPressAction({
    type: 'Button',
    id: 'data-export-prepare',
    props: { children: 'Prepare export', variant: 'solid' },
    actions: [
      createSetStateAction('dataExchange.exportName', name),
      { target: { capability: EXPORT, input: selection, result: 'dataExchange.export' } },
    ],
  });
  const link = createPreparedLink({
    id: 'data-export-link',
    href: { capability: EXPORT, result: 'dataExchange.export', path: 'url' },
    label: readState('dataExchange.exportName', ''),
  });
  const failure = createOperationError('data-export-failure');

  return {
    nodes: [
      createNode('Heading', 'data-export-records', { text: 'Export records', level: 2 }),
      createNode('Text', 'data-export-note', {
        text: 'Contains only the records you may see. Raw leaves out the normalized number where the reported text is kept; qualifiers and uncertainty stay in both.',
        variant: 'bodySmall',
      }),
      resource.node,
      representation.node,
      format.node,
      prepare.node,
      ...link.nodes,
      ...failure.nodes,
    ],
    dataBindings: {
      ...resource.bindings,
      ...representation.bindings,
      ...format.bindings,
      ...prepare.bindings,
      ...link.dataBindings,
      ...failure.dataBindings,
    },
  };
}
