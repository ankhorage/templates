import type { BindingExpression } from '@ankhorage/contracts';

import type { FormField } from '../types/sampling.js';
import optionalStateRef from './optionalStateRef.js';

/*** Map the entries of one form to the request body; dotted names become JSON objects. */
export default function createRequestBody(
  formId: string,
  fields: readonly FormField[],
): Readonly<Record<string, BindingExpression>> {
  const entries = fields.map(({ name }) => {
    const [field = name, member] = name.split('.');
    return { field, member, value: optionalStateRef(`forms.${formId}.${name}`) };
  });
  return Object.fromEntries(
    entries.map(({ field, member, value }) => {
      if (member === undefined) return [field, value];
      const members = entries
        .filter((entry) => entry.field === field)
        .map((entry) => [entry.member ?? '', entry.value]);
      return [field, { kind: 'object', fields: Object.fromEntries(members) }];
    }),
  );
}
