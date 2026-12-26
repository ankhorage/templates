import type { BindingExpression } from '@ankhorage/contracts';

import type { RecordList } from '../types/sampling.js';

/*** Offer the records of a list as selectable options that keep their identifier as value. */
export default function createRecordOptions(list: RecordList, label: string): BindingExpression {
  return {
    kind: 'project',
    source: list.rows,
    fields: { value: 'id', label },
    fallbacks: { label: ['id'] },
  };
}
