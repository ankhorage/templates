import { expect, test } from 'bun:test';

import { resolveTemplate } from '../src/index.js';

test('Acquisition serializes ordered Timeline media markers', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const history = manifest.screens['company-detail-wetzikon-technik']?.root.children?.find(
    ({ id }) => id === 'company-history-wetzikon-technik',
  );
  const serializedHistory = JSON.stringify(history);

  expect(serializedHistory).toContain('"type":"Timeline"');
  expect(serializedHistory).toMatch(
    /added-to-acquisition[\s\S]*first-call-attempt[\s\S]*follow-up-scheduled[\s\S]*note-added/,
  );
  expect(serializedHistory.match(/"marker":\{"mediaId":"acquisition-target"\}/g)).toHaveLength(4);
});
