import {
  COLOR_HARMONY_CATALOG,
  DEFAULT_SEMANTIC_STATUS_COLOR_SEEDS,
} from '@ankhorage/color-theory';
import type { ThemeConfig } from '@ankhorage/contracts';

/***
 * List the swatch names a `ThemeColorSwatchReference` can select: the named definitions, the neutral
 * and status swatches and the palette roles of each requested mode's harmony. A reference that has to
 * resolve in several modes is offered only the names all of them generate.
 */
export function listThemeSwatchIds(
  theme: ThemeConfig,
  modes: readonly ('dark' | 'light')[] = ['light', 'dark'],
): readonly string[] {
  const palettes = modes.map((mode): readonly string[] => {
    const { harmony } = mode === 'light' ? theme.light : theme.dark;
    return COLOR_HARMONY_CATALOG.find(({ id }) => id === harmony)?.roles ?? [];
  });
  const shared = (palettes[0] ?? []).filter((role) =>
    palettes.every((palette) => palette.includes(role)),
  );
  return [
    ...shared,
    'neutral',
    ...Object.keys(DEFAULT_SEMANTIC_STATUS_COLOR_SEEDS),
    ...Object.keys(theme.colors?.definitions ?? {}),
  ];
}
