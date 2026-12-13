import { describe, expect, test } from 'bun:test';

import { parseCapabilityCatalog } from '@ankhorage/capability';
import type { AnkhPackageMetadata } from '@ankhorage/contracts/cli';

import packageJson from '../package.json';
import { CAPABILITIES } from '../src/capabilities/index.js';

const CARET_SEMVER_RANGE = /^\^\d+\.\d+\.\d+$/u;

describe('package metadata', () => {
  test('publishes the expected Ankh metadata and template assets', () => {
    const expectedAnkhMetadata = {
      category: 'templates',
      provider: './dist/cli/index.js',
      capabilities: CAPABILITIES.map(({ access, binding, ...capability }) => ({
        ...capability,
        access: [...access],
        binding: { ...binding, bindableAs: [...binding.bindableAs] },
      })),
    } satisfies AnkhPackageMetadata;

    expect(packageJson.name).toBe('@ankhorage/templates');
    expect(packageJson.type).toBe('module');
    expect(packageJson.exports['./authoring']).toEqual({
      types: './dist/authoring/index.d.ts',
      browser: './dist/authoring/index.js',
      'react-native': './dist/authoring/index.js',
      import: './dist/authoring/index.js',
    });
    expect(packageJson.files).toEqual([
      'dist',
      'src/templates/categories/**/assets/**',
      'CHANGELOG.md',
    ]);
    expect(packageJson.bin).toEqual({
      'ankhorage-templates': './dist/cli/standalone.js',
    });
    expect(packageJson.scripts).not.toHaveProperty('prepublishOnly');
    expect(packageJson.ankh).toEqual({
      category: expectedAnkhMetadata.category,
      provider: expectedAnkhMetadata.provider,
      capabilities: [...expectedAnkhMetadata.capabilities],
    });
    expect(packageJson.dependencies['@ankhorage/contracts']).toMatch(CARET_SEMVER_RANGE);
    expect(packageJson.dependencies['@ankhorage/capability']).toMatch(CARET_SEMVER_RANGE);
    expect(packageJson.dependencies['@ankhorage/navigator']).toMatch(CARET_SEMVER_RANGE);
  });

  test('publishes a canonical capability catalog', () => {
    expect(parseCapabilityCatalog(CAPABILITIES)).toEqual(CAPABILITIES);
  });
});
