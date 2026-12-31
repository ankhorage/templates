import { expect, test } from 'bun:test';

import { createLindasZefixOpenDataApi } from '@ankhorage/data-sources';

import { resolveTemplate } from '../src/index.js';

test('Acquisition declares the LINDAS text and UID searches next to published location discovery', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const published = createLindasZefixOpenDataApi().endpoints['company-discovery']?.operations;
  const operations =
    manifest.infra.apis?.['lindas-zefix']?.endpoints['company-discovery']?.operations;

  expect(Object.keys(operations ?? {})).toEqual([
    ...Object.keys(published ?? {}),
    'company.search-by-text',
    'company.search-by-uid',
  ]);
  for (const operation of Object.values(operations ?? {})) {
    expect(operation).toMatchObject({ intent: 'read', method: 'POST' });
  }
});
