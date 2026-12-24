import type { UiComponentColorDomain } from '@ankhorage/contracts/ui';
import type {
  StructurePresentationChoice,
  StructureProjectionInput,
} from '@ankhorage/zora/structure-projection';

import { createSwatchPresentation } from './createSwatchPresentation.js';

/***
 * Owner hints for one color position, derived only from its published `colorDomain`: the forms an
 * author can switch between, each with a valid initial value, and the swatch reference fields.
 */
export function createColorPresentation(
  domain: UiComponentColorDomain,
  swatchIds: readonly string[],
  path: string,
): NonNullable<StructureProjectionInput['presentation']> {
  const choices = colorChoices(domain, swatchIds);
  const [first] = choices;
  const hint = {
    ...(first === undefined ? {} : { initialValue: first.initialValue }),
    // Choices carry their own editors; a single form is edited by the position itself.
    ...(choices.length > 1 ? { choices } : first?.presentation),
  };
  return {
    ...(domain.swatchReference === true ? createSwatchPresentation(path, swatchIds) : {}),
    [path]: hint,
  };
}

/*** List the forms a domain allows. A swatch form needs a swatch name the theme can resolve. */
function colorChoices(
  { roles, scalar, swatchReference }: UiComponentColorDomain,
  swatchIds: readonly string[],
): readonly StructurePresentationChoice[] {
  const [role] = roles ?? [];
  const swatch = swatchIds.includes('neutral') ? 'neutral' : swatchIds[0];
  const forms: readonly (false | StructurePresentationChoice)[] = [
    role !== undefined && {
      initialValue: role,
      label: 'Role',
      // Beside free text, the listed options are what tells a role apart from another string.
      ...(scalar === undefined
        ? {}
        : { presentation: { options: roles?.map((id) => ({ label: id, value: id })) ?? [] } }),
    },
    scalar === 'paint' && { initialValue: '#000000', label: 'Paint' },
    scalar === 'opaqueHex' && {
      initialValue: '#000000',
      label: 'HEX',
      presentation: { editor: 'color' },
    },
    swatchReference === true &&
      swatch !== undefined && {
        initialValue: { color: swatch, step: 500 },
        label: 'Swatch',
      },
  ];
  return forms.filter((form) => form !== false);
}
