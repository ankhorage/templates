import type { BindingExpression, PropBinding } from '@ankhorage/contracts';

import { createHeadingNode } from '../../../../../internal/createHeadingNode.js';
import { createTextNode } from '../../../../../internal/createTextNode.js';
import type { RecordSection } from '../types/dataExchange.js';
import createRecordTable from './createRecordTable.js';

/*** Create one titled, loaded record table with honest loading and failure states. */
export default function createRecordSection(
  id: string,
  title: string,
  resource: string,
): RecordSection {
  const capability = `api.urban-water-monitor.${resource}.list` as const;
  const result = `dataExchange.${resource}`;
  const rows: BindingExpression = { capability, result, path: 'data' };
  const count: BindingExpression = {
    kind: 'string',
    parts: [
      { kind: 'transform', value: rows, transforms: ['length', 'string'] },
      { kind: 'literal', value: ' records loaded' },
    ],
  };

  return {
    nodes: [
      createHeadingNode(`${id}-title`, title, 2),
      createTextNode(`${id}-status`, '', 'bodySmall'),
      createRecordTable(`${id}-table`, resource),
    ],
    loader: { capability, result },
    dataBindings: {
      [`${id}-status`]: {
        componentId: `${id}-status`,
        componentType: 'Text',
        props: {
          text: createStatus(
            count,
            'Loading records…',
            'Records could not be loaded. The table is not a complete result.',
          ),
        },
      },
      [`${id}-table`]: {
        componentId: `${id}-table`,
        componentType: 'DataTable',
        props: { rows: { value: { kind: 'fallback', value: rows, fallback: emptyRows() } } },
      },
    },
  };
}

/*** Bind a status text with a distinct message while loading and after a failed load. */
function createStatus(value: BindingExpression, loading: string, error: string): PropBinding {
  return {
    value,
    loading: { state: 'loading', value: { kind: 'literal', value: loading } },
    error: { state: 'error', value: { kind: 'literal', value: error } },
  };
}

/*** Create the literal empty row list used until records are available. */
function emptyRows(): BindingExpression {
  return { kind: 'literal', value: [] };
}
