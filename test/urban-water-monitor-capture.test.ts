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
  return { fire, read, routes };
}

test('Urban Water Monitor collects photos, gates review and queues the entered draft', async () => {
  const { fire, read, routes } = createCaptureHarness();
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
  expect(read('capture.queue')).toBeUndefined();

  await fire('capture-type', 'select.valueChange', { value: 'litter' });
  await fire('capture-notes', 'textInput.changeText', { value: 'Bottles by the drain' });
  await fire('capture-review', 'button.press');
  await fire('capture-confirm', 'button.press');

  expect(routes).toEqual(['/capture/review', '/capture/confirmed']);
  expect(read('capture.queue')).toMatchObject([
    {
      type: 'Litter / Debris',
      location: 'Riverside Park',
      notes: 'Bottles by the drain',
      photos: [{ uri: 'file:///one.jpg' }, { uri: 'file:///two.jpg' }],
      status: 'Queued on this device — not submitted',
    },
  ]);
  expect(read('capture.photos')).toEqual([]);
  expect(read('capture.type')).toBe('');
});
