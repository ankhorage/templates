import type { BindingExpression, BindingValue } from '@ankhorage/contracts';

/*** Create a literal binding expression. */
export default function literal(value: BindingValue): BindingExpression {
  return { kind: 'literal', value };
}
