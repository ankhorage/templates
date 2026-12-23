import { expect, test } from 'bun:test';

import { composeRuntimeCapabilityExecutor } from '@ankhorage/runtime';

import { CAPABILITIES } from '../src/capabilities/index.js';

const MUTATION_CAPABILITY_IDS = [
  'templates.manifest.screen.create',
  'templates.manifest.screen.upsert',
  'templates.manifest.screen.remove',
  'templates.manifest.instance-property.update',
  'templates.manifest.binding.prop.upsert',
  'templates.manifest.binding.prop.remove',
  'templates.manifest.binding.event.append',
  'templates.manifest.binding.event.remove',
  'templates.manifest.binding.event.move',
  'templates.manifest.media.url.register',
  'templates.manifest.media.remove',
] as const;

test('publishes only the existing manifest mutation operations as action capabilities', () => {
  const mutations = CAPABILITIES.filter(({ id }) => id.startsWith('templates.manifest.'));

  expect([...mutations.map(({ id }) => id)]).toEqual([...MUTATION_CAPABILITY_IDS]);
  for (const mutation of mutations) {
    expect(mutation.access).toEqual(['invoke']);
    expect(mutation.binding).toEqual({ bindableAs: ['target'], kind: 'action' });
    expect(mutation.owner).toBe('@ankhorage/templates');
  }
});

test('does not grant manifest mutation authority from capability metadata', async () => {
  const [capability] = MUTATION_CAPABILITY_IDS;
  const withoutHost = composeRuntimeCapabilityExecutor({});
  const rejected = await withoutHost({ capability });

  expect(rejected).toEqual({
    diagnostics: [
      {
        code: 'missing-operation',
        message: `Capability '${capability}' has no configured executor.`,
        severity: 'error',
      },
    ],
    ok: false,
  });
});
