import type { ThemeRecipeOverrideValue } from '@ankhorage/contracts';
import type { StructureDescriptor } from '@ankhorage/structure';

import { createColorContract } from './createColorContract.js';

/*** Check one value against a field structure produced by `listComponentRecipeDescriptors`. */
export function isComponentRecipeFieldValue(
  structure: StructureDescriptor,
  value: unknown,
  swatchIds: readonly string[],
): value is ThemeRecipeOverrideValue {
  if (structure.kind === 'enum') return structure.values.some((option) => option === value);
  // Only color fields are unions: a published role or a swatch reference.
  if (structure.kind === 'union') {
    const reference = createColorContract({ swatchReference: true }, swatchIds);
    return (
      structure.variants.some(
        (variant) => variant.kind === 'enum' && variant.values.some((role) => role === value),
      ) || reference?.accepts(value) === true
    );
  }
  return (
    structure.kind === 'scalar' &&
    (structure.type === 'boolean' || structure.type === 'string') &&
    typeof value === structure.type
  );
}
