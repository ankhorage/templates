import { resolveZoraThemeRecipeTokenOptions } from '@ankhorage/zora/metadata';
import type { ZoraThemeRecipeTokenFieldMeta } from '@ankhorage/zora/metadata';

/***
 * Ask ZORA which token references a recipe field can select in a compiled theme. Returns
 * `undefined` for a token family ZORA offers no options for, which keeps the field read-only.
 */
export function resolveRecipeTokenOptions(
  surfaceTheme: Parameters<typeof resolveZoraThemeRecipeTokenOptions>[0],
  field: Pick<ZoraThemeRecipeTokenFieldMeta, 'tokenFamily'>,
): readonly string[] | undefined {
  try {
    return resolveZoraThemeRecipeTokenOptions(surfaceTheme, field);
  } catch (error) {
    // ZORA signals an unsupported family with a RangeError; it alone decides which ones are.
    if (error instanceof RangeError) return undefined;
    throw error;
  }
}
