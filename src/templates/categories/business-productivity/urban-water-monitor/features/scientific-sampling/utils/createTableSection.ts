import type { EventBinding } from '@ankhorage/contracts';

import { createHeadingNode } from '../../../../../../../internal/createHeadingNode.js';
import type { RecordList, ScienceSection } from '../types/sampling.js';

interface TableInput {
  readonly id: string;
  readonly title: string;
  readonly list: RecordList;
  /** Column header per record field. */
  readonly columns: Readonly<Record<string, string>>;
  readonly onActivate?: readonly EventBinding[];
}

/*** Show the persisted records of one collection. */
export default function createTableSection(input: TableInput): ScienceSection {
  const id = `uwm-${input.id}-table`;
  const columns = Object.entries(input.columns).map(([accessor, header]) => ({
    id: accessor,
    accessor,
    header,
  }));
  return {
    nodes: [
      createHeadingNode(`${id}-title`, input.title),
      {
        id,
        type: 'DataTable',
        props: { rows: [], columns, rowKey: 'id', emptyTitle: 'No records returned' },
      },
    ],
    bindings: {
      [id]: {
        componentId: id,
        componentType: 'DataTable',
        props: { rows: { value: input.list.rows } },
        ...(input.onActivate === undefined ? {} : { events: { rowActivate: input.onActivate } }),
      },
    },
    lists: [input.list],
  };
}
