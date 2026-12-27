import type { BindingExpression } from '@ankhorage/contracts';

import literal from './literal.js';

/*** Turn a closed value list of the data model into selectable options. */
export default function createChoiceOptions(
  choices: Readonly<Record<string, string>>,
): BindingExpression {
  return literal(Object.entries(choices).map(([value, label]) => ({ value, label })));
}
