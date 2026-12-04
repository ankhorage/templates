import { expect, test } from 'bun:test';

import { resolveTemplate } from '../src/index.js';

test('Acquisition serializes ordered Timeline media markers', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const serializedHistory = JSON.stringify(manifest.screens['company-detail-wetzikon-technik']);

  expect(serializedHistory).toContain('"type":"Timeline"');
  expect(serializedHistory).toContain('"id":"company-history-wetzikon-technik"');
  expect(serializedHistory).toMatch(
    /added-to-acquisition[\s\S]*first-call-attempt[\s\S]*follow-up-scheduled[\s\S]*note-added/,
  );
  expect(serializedHistory.match(/"marker":\{"mediaId":"acquisition-target"\}/g)).toHaveLength(4);
});

test('Acquisition composes compact selectable company results and responsive detail cards', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const serializedScreen = JSON.stringify(manifest.screens.acquisition);
  const serializedBindings = JSON.stringify(manifest.dataBindings);

  expect(serializedScreen).toContain('"rowKey":"route"');
  expect(serializedScreen).toContain('"kind":"image"');
  expect(serializedScreen).toContain('"kind":"link"');
  expect(serializedScreen).toContain('https://wetzikon-technik.ch');
  expect(serializedScreen).not.toContain('"minWidth":720');
  expect(serializedBindings).toContain('dataTable.selectionChange');
  expect(serializedBindings).toContain('acquisition.selectedCompanyRoutes');
  expect(serializedBindings).toContain('dataTable.rowActivate');
  expect(serializedBindings).toContain('navigator.navigate');
  expect(serializedBindings).toContain('acquisition.zefix.search');
  expect(serializedBindings).toContain('acquisition.selectedZefixCompanyUids');
  expect(serializedBindings).toContain('acquisition.activeZefixCompanyUid');
  expect(serializedScreen).toContain('"id":"acquisition-company-count"');
  expect(serializedScreen).toContain('"id":"acquisition-sample-data-notice"');
  expect(serializedScreen).toContain('"type":"Grid"');
  expect(serializedScreen).toContain('"cols":2');
  expect(serializedScreen).toContain('"emptyTitle":"No companies found"');
  expect(serializedScreen).toContain('"mediaId":"company-placeholder"');
});
