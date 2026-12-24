import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

/***
 * Owner hints for the fields of one swatch reference position: the selectable swatch names, and an
 * alpha that is written on Apply because partially typed numbers are not yet valid.
 */
export function createSwatchPresentation(
  path: string,
  swatchIds: readonly string[],
): NonNullable<StructureProjectionInput['presentation']> {
  const field = (name: string) => (path === '' ? name : `${path}/${name}`);
  return {
    [field('color')]: { options: swatchIds.map((id) => ({ label: id, value: id })) },
    [field('alpha')]: { commit: 'explicit', initialValue: 1 },
  };
}
