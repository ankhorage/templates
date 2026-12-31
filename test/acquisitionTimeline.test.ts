import { expect, test } from 'bun:test';

import { resolveTemplate } from '../src/index.js';

test('Acquisition excludes fictional company history from the production manifest', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const serialized = JSON.stringify(manifest);

  expect(serialized).not.toContain('Wetzikon Technik');
  expect(serialized).not.toContain('Sample event');
  expect(serialized).not.toContain('company-detail-wetzikon-technik');
});

test('Acquisition composes live-provider detail and lifecycle bindings', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const serializedScreen = JSON.stringify(manifest.screens['acquisition-company']);
  const serializedListScreen = JSON.stringify(manifest.screens['acquisition-list-company']);
  const serializedBindings = JSON.stringify(manifest.dataBindings);

  expect(serializedBindings).toContain('select.valueChange');
  expect(serializedBindings).toContain('acquisition.zefix.company');
  expect(serializedListScreen).toContain('"type":"Timeline"');
  expect(serializedListScreen).toContain('"title":"Company Basics"');
  expect(serializedListScreen).toContain('"text":"Contacts"');
  expect(serializedListScreen).toContain('"text":"History"');
  expect(serializedListScreen).toContain('"text":"Next Step"');
  expect(serializedScreen).toContain('"id":"company-add-to-list"');
  expect(serializedScreen).not.toContain('"mediaId":"acquisition-sidebar-background"');
  expect(serializedScreen).toContain('"mediaId":"company-placeholder"');
  expect(serializedListScreen).toContain('"mediaId":"company-placeholder"');
  expect(JSON.stringify(manifest.dataBindings?.['list-activity-timeline'])).toContain(
    'api.acquisition.activity.list',
  );
});
