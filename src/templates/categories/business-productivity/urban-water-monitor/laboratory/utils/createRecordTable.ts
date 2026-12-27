import type { LabList, LabSection } from '../types/laboratory.js';
import createLabList from './createLabList.js';

/*** Create a table of the loaded records of one collection, showing each field as stored. */
export default function createRecordTable(
  id: string,
  list: LabList,
  columns: readonly string[],
): LabSection {
  return {
    node: {
      id,
      type: 'DataTable',
      props: {
        rowKey: 'id',
        rows: [],
        density: 'compact',
        columns: columns.map((field) => ({
          id: field,
          header: field.replaceAll('_', ' '),
          accessor: field,
        })),
        emptyTitle: 'No records loaded',
        emptyDescription:
          'Nothing is listed until records exist and your access allows the request.',
      },
    },
    bindings: {
      [id]: {
        componentId: id,
        componentType: 'DataTable',
        props: {
          rows: {
            value: {
              kind: 'fallback',
              value: {
                capability: createLabList(list).capability,
                result: list.slot,
                path: 'data',
              },
              fallback: { kind: 'literal', value: [] },
            },
          },
        },
      },
    },
  };
}
