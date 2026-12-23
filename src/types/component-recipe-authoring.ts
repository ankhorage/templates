import type { StructureObjectDescriptor } from '@ankhorage/structure';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

/*** One component recipe derived from the metadata its UI owner publishes. */
export interface ComponentRecipeDescriptor {
  /*** Owner labels, descriptions and defaults for the projected fields. */
  readonly presentation: NonNullable<StructureProjectionInput['presentation']>;
  /*** Token fields: the owner publishes a token family but no options, so they cannot be edited. */
  readonly readOnlyFields: readonly string[];
  readonly recipeName: string;
  /*** Optional persisted fields of `ThemeConfig.recipes.components[recipeName]`. */
  readonly structure: StructureObjectDescriptor;
  readonly description?: string;
}
