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
          if (request.capability !== 'navigator.navigate') {
            return Promise.resolve({ ok: false, diagnostics: [] });
          }
          routes.push((request.input as { route: string }).route);
          return Promise.resolve({ ok: true, data: null });
        },
      }),
    });
  const read = (path: string) => {
    const result = stateAdapter.get(`urbanWater.${path}`);
    return result.ok ? result.data : undefined;
  };
  return { fire, read, requests, routes };
}

test('Urban Water Monitor collects photos, gates review and saves the entered draft through the report operation', async () => {
  const { fire, read, requests, routes } = createCaptureHarness();
  const photo = (uri: string) => ({ value: { kind: 'local', uri } });

  await fire('capture-add-photo', 'uploader.valueChange', photo('file:///one.jpg'));
  await fire('capture-add-photo', 'uploader.valueChange', photo('file:///two.jpg'));
  expect(read('capture.photos')).toEqual([
    { kind: 'local', uri: 'file:///one.jpg' },
    { kind: 'local', uri: 'file:///two.jpg' },
  ]);

  await fire('capture-review', 'button.press');
  await fire('capture-confirm', 'button.press');
  expect(routes).toEqual([]);
  expect(requests).toEqual([]);

  await fire('capture-type', 'select.valueChange', { value: 'litter' });
  await fire('capture-notes', 'textInput.changeText', { value: 'Bottles by the drain' });
  await fire('capture-review', 'button.press');
  await fire('capture-confirm', 'button.press');

  expect(routes).toEqual(['/capture/review', '/capture/confirmed']);
  expect(requests).toMatchObject([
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
  ]);
  expect(read('capture.queue')).toBeUndefined();
  expect(read('capture.photos')).toEqual([]);
  expect(read('capture.type')).toBe('');
});
