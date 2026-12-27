import { expect, test } from 'bun:test';

import { dispatchScienceEventAsync, resolveScienceText } from './fixtures/scienceEvents.js';

test('a scanned code fills its entry and closes the scanner', async () => {
  for (const [form, field] of [
    ['sample', 'qr_code'],
    ['deployment', 'sampler_code'],
    ['custody', 'scanned_code'],
  ] as const) {
    const scan = await dispatchScienceEventAsync({
      nodeId: `uwm-${form}-${field}-scan-camera`,
      type: 'barcodeScanner.barcodeScanned',
      payload: { data: 'QR-42', type: 'qr' },
    });

    expect(scan.read(`uwmSampling.forms.${form}.${field}`)).toBe('QR-42');
    expect(scan.read('uwmSampling.scanner')).toBe('');
  }
});

test('an upload stores the private reference only after the service confirmed it', async () => {
  const asset = { contentType: 'image/jpeg', kind: 'local', uri: 'file:///photo.jpg' };
  const reference = {
    checksum: 'sha256:a',
    media_type: 'image/jpeg',
    uri: 'uwm-file://scope/a.jpg',
  };
  const upload = (accept: boolean) =>
    dispatchScienceEventAsync({
      nodeId: 'uwm-photo-upload-image',
      type: 'uploader.uploadRequest',
      payload: { asset },
      accept,
      data: { data: reference },
      forms: { photo: { uri: 'uwm-file://scope/earlier.jpg' } },
    });

  const stored = await upload(true);
  expect(stored.calls).toEqual([
    { capability: 'api.urban-water-monitor.projects.uwm.files.upload', input: { body: asset } },
  ]);
  expect(stored.read('uwmSampling.forms.photo')).toEqual(reference);

  const rejected = await upload(false);
  expect(rejected.read('uwmSampling.forms.photo.uri')).toBeUndefined();
  expect(resolveScienceText('uwm-photo-upload-status', rejected.statuses.at(-1))).toStartWith(
    'Not stored.',
  );
});

test('saving a photo links the stored reference and leaves the actor to the host', async () => {
  const entries = { checksum: 'sha256:a', subject_id: 'note-1', uri: 'uwm-file://scope/a.jpg' };
  const { calls, read } = await dispatchScienceEventAsync({
    nodeId: 'uwm-photo-submit',
    forms: { photo: entries },
  });

  expect(calls[0]?.input).toEqual({ body: entries });
  expect(read('uwmSampling.forms.photo')).toBeUndefined();
});
