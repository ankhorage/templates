import type { BindingExpression } from '@ankhorage/contracts';

import literal from './literal.js';

/*** Name how a stored record is known; a modelled record is never presented as observed. */
export default function evidenceLabel(evidenceClass: BindingExpression): BindingExpression {
  return {
    kind: 'lookup',
    source: evidenceClass,
    cases: [
      { key: 'measured', value: literal('Measured record') },
      { key: 'observed', value: literal('Observed record') },
      { key: 'modelled', value: literal('Inferred by a model · not observed') },
    ],
    fallback: literal('Evidence class not recorded'),
  };
}
