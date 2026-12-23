import { expect, test } from 'bun:test';

import { compileZoraTheme, createZoraThemeConfig } from '@ankhorage/zora/theme';

import { resolveRecipeTokenOptions } from '../src/authoring/resolveRecipeTokenOptions.js';

const { surfaceTheme } = compileZoraTheme(createZoraThemeConfig()).light;

test.each(['colors', 'shadows', 'typography'] as const)(
  'offers no options for the unsupported %s family',
  (tokenFamily) => {
    expect(resolveRecipeTokenOptions(surfaceTheme, { tokenFamily })).toBeUndefined();
  },
);
