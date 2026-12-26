import type { BindingExpression, SerializableValue } from '@ankhorage/contracts';

/*** Create a literal binding expression. */
export function literal(value: SerializableValue): BindingExpression {
  return { kind: 'literal', value };
}
