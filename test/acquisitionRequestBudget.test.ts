import { expect, test } from 'bun:test';

import { resolveTemplate } from '../src/index.js';

test('declares the Acquisition request budget for Production only', () => {
  const { environments } = resolveTemplate(
    'business_productivity',
    'acquisition',
  ).createAppManifest().infra;

  expect(environments.production?.requestBudget).toEqual({
    limit: 30,
    windowMs: 60_000,
    minIntervalMs: 2_000,
    timeoutMs: 15_000,
  });
  expect(environments.local).not.toHaveProperty('requestBudget');
});
