import type { BindingExpression, ScreenDataLoaderDefinition } from '@ankhorage/contracts';

/*** Declare a screen loader that keeps one filtered collection read in a result slot. */
export default function loadRecords(
  capability: `${string}.${string}`,
  result: string,
  query: Readonly<Record<string, BindingExpression>>,
): ScreenDataLoaderDefinition {
  return { capability, result, input: { query: { kind: 'object', fields: query } } };
}
