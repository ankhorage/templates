import { STRUCTURE_DESCRIPTOR, type ThemeConfig } from '@ankhorage/contracts';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

import { createSwatchPresentation } from './createSwatchPresentation.js';
import { listThemeSwatchIds } from './listThemeSwatchIds.js';

/***
 * Owner hints for one theme's `ThemeColorConfig`, keyed below `prefix`: definitions use the color
 * picker, and each mode's manual roles offer the swatches that mode can resolve.
 */
export function createThemeColorPresentation(
  theme: ThemeConfig,
  prefix: string,
): NonNullable<StructureProjectionInput['presentation']> {
  const roles = Object.keys(
    STRUCTURE_DESCRIPTOR.descriptors.ThemeColorManualRoleMappings.descriptor.fields,
  );
  const hints = (['light', 'dark'] as const).flatMap((mode) => {
    const swatchIds = listThemeSwatchIds(theme, [mode]);
    return roles.map((role) => {
      const path = `${prefix}mapping/${mode}/roles/${role}`;
      // The background is the root backdrop, so its published descriptor allows no translucency.
      const opaque = role === 'background';
      const { [`${path}/alpha`]: alpha, ...color } = createSwatchPresentation(path, swatchIds);
      return {
        [path]: { initialValue: { color: 'neutral', step: opaque ? 50 : 500 } },
        ...color,
        ...(opaque || alpha === undefined ? {} : { [`${path}/alpha`]: alpha }),
      };
    });
  });
  return Object.assign(
    { [`${prefix}definitions/*`]: { editor: 'color', initialValue: '#000000' } },
    ...hints,
  ) as NonNullable<StructureProjectionInput['presentation']>;
}
