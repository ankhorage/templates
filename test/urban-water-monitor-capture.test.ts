import { expect, test } from 'bun:test';

import {
  composeRuntimeCapabilityExecutor,
  createRuntimeMemoryStateAdapter,
  dispatchRuntimeComponentEvent,
} from '@ankhorage/runtime';

import { resolveTemplate } from '../src/index';

/*** Runs Field Capture bindings through the published dispatcher with in-memory state. */
function createCaptureHarness() {
  const { dataBindings = {} } = resolveTemplate(
    'business_productivity',
    'urban-water-monitor',
  ).createAppManifest();
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const routes: unknown[] = [];
  const requests: unknown[] = [];
  const fire = (id: string, type: string, payload: Record<string, unknown> = {}) =>
    dispatchRuntimeComponentEvent({
      dataBindings,
      stateAdapter,
      node: { id, type: 'View' },
      eventName: type.slice(type.indexOf('.') + 1),
      event: { type, sourceNodeId: id, payload },
      executeCapability: composeRuntimeCapabilityExecutor({
        stateAdapter,
        capabilityExecutor: (request) => {
          if (request.capability === 'api.urban-water-monitor.report.create') {
            requests.push(request);
            return Promise.resolve({ ok: true, data: { id: 'saved-report' } });
          }
          if (request.capability === 'api.urban-water-monitor.projects.uwm.files.upload') {
            requests.push(request);
            return Promise.resolve({
              ok: true,
              data: {
                data: {
                  checksum: 'sha256:evidence',
                  media_type: 'image/jpeg',
                  uri: 'uwm-file://private/report-evidence.jpg',
                },
              },
            });
          }
          if (request.capability === 'api.urban-water-monitor.media.create') {
            requests.push(request);
            return Promise.resolve({ ok: true, data: { id: 'saved-evidence' } });
          }
          if (request.capability !== 'navigator.navigate') {
            return Promise.resolve({ ok: false, diagnostics: [] });
          }
          routes.push((request.input as { route: string }).route);
          return Promise.resolve({ ok: true, data: null });
        },
      }),
    });
  return { fire, read: (path: string) => readCaptureState(stateAdapter, path), requests, routes };
}

/** Read one capture value from the test Runtime state. */
function readCaptureState(
  stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>,
  path: string,
) {
  const result = stateAdapter.get(`urbanWater.${path}`);
  return result.ok ? result.data : undefined;
}

type CaptureHarness = ReturnType<typeof createCaptureHarness>;

/** Assert the private upload responses retained capture provenance. */
function expectCapturedEvidence({ read }: CaptureHarness) {
  expect(read('capture.photos')).toEqual([
    { createdAt: '2026-12-28T12:00:00.000Z', kind: 'local', uri: 'file:///one.jpg' },
    { createdAt: '2026-12-28T12:00:00.000Z', kind: 'local', uri: 'file:///two.jpg' },
  ]);
  expect(read('capture.evidence')).toEqual([
    {
      captured_at: '2026-12-28T12:00:00.000Z',
      checksum: 'sha256:evidence',
      media_type: 'image/jpeg',
      uri: 'uwm-file://private/report-evidence.jpg',
    },
    {
      captured_at: '2026-12-28T12:00:00.000Z',
      checksum: 'sha256:evidence',
      media_type: 'image/jpeg',
      uri: 'uwm-file://private/report-evidence.jpg',
    },
  ]);
}

/** Assert a confirmed report is linked to every successfully stored evidence file. */
function expectPersistedCapture({ read, requests, routes }: CaptureHarness) {
  expect(routes).toEqual(['/capture/review', '/capture/confirmed']);
  expect(requests).toMatchObject([
    {
      capability: 'api.urban-water-monitor.projects.uwm.files.upload',
      input: { body: { kind: 'local', uri: 'file:///one.jpg' } },
    },
    {
      capability: 'api.urban-water-monitor.projects.uwm.files.upload',
      input: { body: { kind: 'local', uri: 'file:///two.jpg' } },
    },
    {
      capability: 'api.urban-water-monitor.report.create',
      input: {
        body: {
          audience_role: 'citizen_scientist',
          body: 'Location: Riverside Park\nMode: Observation\nDetails: Bottles by the drain\nTrust class: Field observation — not a sensor or laboratory measurement.',
          status: 'draft',
          title: 'Field capture: Litter / Debris',
        },
      },
    },
    {
      capability: 'api.urban-water-monitor.media.create',
      input: {
        body: {
          subject_collection: 'uwm_reports',
          subject_id: 'saved-report',
          uri: 'uwm-file://private/report-evidence.jpg',
        },
      },
    },
    {
      capability: 'api.urban-water-monitor.media.create',
      input: {
        body: {
          subject_collection: 'uwm_reports',
          subject_id: 'saved-report',
          uri: 'uwm-file://private/report-evidence.jpg',
        },
      },
    },
  ]);
  expect(read('capture.reportId')).toBe('saved-report');
  expect(read('capture.photos')).toHaveLength(2);
  expect(read('capture.type')).toBe('litter');
}

test('Urban Water Monitor collects photos, gates review and saves the entered draft through the report operation', async () => {
  const { fire, read, requests, routes } = createCaptureHarness();
  const photo = (uri: string) => ({
    asset: { createdAt: '2026-12-28T12:00:00.000Z', kind: 'local', uri },
  });

  await fire('capture-add-photo', 'uploader.uploadRequest', photo('file:///one.jpg'));
  await fire('capture-add-photo', 'uploader.uploadRequest', photo('file:///two.jpg'));
  expectCapturedEvidence({ fire, read, requests, routes });

  await fire('capture-review', 'button.press');
  await fire('capture-confirm', 'button.press');
  expect(routes).toEqual([]);
  expect(requests).toHaveLength(2);

  await fire('capture-type', 'select.valueChange', { value: 'litter' });
  await fire('capture-notes', 'textInput.changeText', { value: 'Bottles by the drain' });
  await fire('capture-review', 'button.press');
  await fire('capture-confirm', 'button.press');

  expectPersistedCapture({ fire, read, requests, routes });
});
