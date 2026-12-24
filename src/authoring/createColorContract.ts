import { COLOR_SWATCH_STEPS, isHexColor } from '@ankhorage/color-theory';
import { STRUCTURE_DESCRIPTOR } from '@ankhorage/contracts';
import type { UiComponentColorDomain } from '@ankhorage/contracts/ui';
import type { StructureDescriptor } from '@ankhorage/structure';
import { isRecord } from '@ankhorage/utility/object';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

import { createColorPresentation } from './createColorPresentation.js';

export interface ColorContract {
  readonly structure: StructureDescriptor;
  readonly accepts: (value: unknown) => boolean;
  /*** Owner hints for one position holding this color, keyed at and below `path`. */
  readonly present: (path: string) => NonNullable<StructureProjectionInput['presentation']>;
}

/***
 * Translate one published `colorDomain` into the structure that edits it and the check that accepts
 * its values. A swatch reference is accepted only with a name the supplied theme can resolve. Returns
 * `undefined` for a domain that declares no accepted member.
 */
export function createColorContract(
  domain: UiComponentColorDomain,
  swatchIds: readonly string[],
): ColorContract | undefined {
  const { roles, scalar, swatchReference } = domain;
  const variants: readonly StructureDescriptor[] = [
    ...(scalar === undefined ? [] : [{ kind: 'scalar', type: 'string' } as const]),
    // A free string already covers the role names, and a second matching variant would be ambiguous.
    ...(roles === undefined || scalar !== undefined
      ? []
      : [{ kind: 'enum', values: roles } as const]),
    ...(swatchReference === true
      ? [
          {
            kind: 'ref',
            id: STRUCTURE_DESCRIPTOR.descriptors.ThemeColorSwatchReference.id,
          } as const,
        ]
      : []),
  ];
  const [first] = variants;
  if (first === undefined) return undefined;
  return {
    structure: variants.length === 1 ? first : { kind: 'union', variants },
    accepts: (value) =>
      typeof value === 'string'
        ? scalar === 'paint' ||
          (scalar === 'opaqueHex' && isHexColor(value)) ||
          roles?.some((role) => role === value) === true
        : swatchReference === true && isSwatchReference(value, swatchIds),
    present: (path) => createColorPresentation(domain, swatchIds, path),
  };
}

/*** Hold one reference to the fields, steps, alpha range and swatch names Contracts allows. */
function isSwatchReference(value: unknown, swatchIds: readonly string[]): boolean {
  if (!isRecord(value)) return false;
  const { alpha, color, step, ...unknownFields } = value;
  return (
    Object.keys(unknownFields).length === 0 &&
    typeof color === 'string' &&
    swatchIds.includes(color) &&
    COLOR_SWATCH_STEPS.some((candidate) => candidate === step) &&
    (alpha === undefined || (typeof alpha === 'number' && alpha >= 0 && alpha <= 1))
  );
}
