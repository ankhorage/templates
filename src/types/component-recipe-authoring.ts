import type { StructureObjectDescriptor } from '@ankhorage/structure';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

/*** One component recipe derived from the metadata its UI owner publishes. */
export interface ComponentRecipeDescriptor {
  /*** Owner labels, descriptions and defaults for the projected fields. */
  readonly presentation: NonNullable<StructureProjectionInput['presentation']>;
  /*** Token fields without selectable references: unsupported, no theme, or an uncompilable theme. */
  readonly readOnlyFields: readonly string[];
  readonly recipeName: string;
  /*** Optional persisted fields of `ThemeConfig.recipes.components[recipeName]`. */
  readonly structure: StructureObjectDescriptor;
  readonly description?: string;
  /*** Owner error that left the token fields without references, when the theme does not compile. */
  readonly tokenDiagnostic?: string;
}
