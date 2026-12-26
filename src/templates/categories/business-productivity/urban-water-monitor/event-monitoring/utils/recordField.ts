import type { BindingExpression } from '@ankhorage/contracts';

/*** Read one field of the record a repeated card renders. */
export default function recordField(field: string): BindingExpression {
  return { capability: 'context.record', path: field };
}
