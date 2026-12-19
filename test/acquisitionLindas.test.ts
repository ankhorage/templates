import { expect, test } from 'bun:test';

import { createLindasZefixOpenDataApi } from '@ankhorage/data-sources';

import { resolveTemplate } from '../src/index.js';

test('Acquisition declares bounded LINDAS location discovery with arbitrary FSO identifiers', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const screen = JSON.stringify(manifest.screens.acquisition);
  const discovery = JSON.stringify(manifest.dataBindings?.['lindas-discover']);
  const results = JSON.stringify(manifest.dataBindings?.['lindas-discovery-results']);

  expect(manifest.infra.apis?.['lindas-zefix']).toEqual(createLindasZefixOpenDataApi());
  expect(screen).toContain('Bern (FSO 2)');
  expect(screen).toContain('Municipality FSO ID (optional)');
  expect(screen).toContain('Result offset (0, 25, 50, ...)');
  expect(discovery).toContain('api.lindas-zefix.company.discover');
  expect(discovery).toContain('"value":25');
  expect(discovery).toContain('"path":"lindas.municipalityId"');
  expect(results).toContain('"state":"loading"');
  expect(results).toContain('"state":"empty"');
  expect(results).toContain('"state":"error"');
  expect(results).toContain('api.zefix.company.get-by-uid');
});
