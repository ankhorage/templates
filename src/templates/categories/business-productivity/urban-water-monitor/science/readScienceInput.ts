import type { BindingExpression } from '@ankhorage/contracts';

import { literal } from '../utils/literal.js';

/*** Build typed transport inputs from explicit science form drafts without scientific calculation. */
export const readScienceInput = {
  text: (name: string): BindingExpression => ({
    capability: 'state.urbanWater',
    path: `science.${name}`,
  }),
  number: (name: string): BindingExpression => ({
    kind: 'transform',
    value: { capability: 'state.urbanWater', path: `science.${name}` },
    transforms: ['number'],
  }),
  range: (name: string): BindingExpression => ({
    kind: 'object',
    fields: {
      point: readScienceInput.number(`${name}.point`),
      lower: readScienceInput.number(`${name}.lower`),
      upper: readScienceInput.number(`${name}.upper`),
    },
  }),
  object: (fields: Readonly<Record<string, BindingExpression>>): BindingExpression => ({
    kind: 'object',
    fields,
  }),
  array: (items: readonly BindingExpression[]): BindingExpression => ({ kind: 'array', items }),
  literal,
};
