import type { StructureDescriptor } from '@ankhorage/structure';

/*** Check one value against a field structure produced by `listComponentRecipeDescriptors`. */
export function isComponentRecipeFieldValue(
  structure: StructureDescriptor,
  value: unknown,
): value is boolean | string {
  if (structure.kind === 'enum') return structure.values.some((option) => option === value);
  return (
    structure.kind === 'scalar' &&
    (structure.type === 'boolean' || structure.type === 'string') &&
    typeof value === structure.type
  );
}
