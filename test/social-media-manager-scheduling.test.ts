import { expect, mock, test } from 'bun:test';

import type { BindingValue, UiNode } from '@ankhorage/contracts';

import { resolveTemplate } from '../src/index';

await mock.module('react-native', () => ({
  StyleSheet: { create: <T>(styles: T) => styles },
  Text: () => null,
  View: () => null,
}));

const runtime = await import('@ankhorage/runtime');
const manifest = resolveTemplate('social_community', 'social-media-manager').createAppManifest();
const PREFIX = 'social-media-manager';
const dataBindings = manifest.dataBindings ?? {};
const SCHEDULE = 'api.social-manager.projects.social.publications.schedule';
const PUBLISH = 'api.social-manager.projects.social.publications.publish';

/*** Provide one saved, unchanged draft with a selected destination. */
function savedDraft(): Record<string, BindingValue> {
  const draft = {
    connectionId: 'connection-1',
    targetId: 'target-1',
    text: 'Caption',
    title: 'Launch',
  };
  const destination = `${draft.connectionId}@${draft.targetId}`;
  const signature = [draft.title, draft.text, '', destination]
    .map((part) => `${part}\u001f`)
    .join('');
  return {
    ...draft,
    id: 'draft-1',
    revision: 3,
    selectedIndex: 0,
    selectedDestinations: [
      {
        connectionId: draft.connectionId,
        targetId: draft.targetId,
        text: draft.text,
        mediaIds: [],
      },
    ],
    savedSignature: `${signature}1`,
  };
}

const GENERIC_FAILURE = 'The operation could not be completed. Please try again.';

/*** Answer every host call the same way, optionally rejecting with one code, and record it. */
function createRecorder(accepts: boolean, code?: string) {
  const calls: { capability: string; input: unknown }[] = [];
  return {
    calls,
    execute: (args: { capability: string; input?: unknown }) => {
      calls.push({ capability: args.capability, input: args.input });
      const data = { run: { id: 'run-1', status: 'waiting_for_approval' } };
      return Promise.resolve(
        accepts
          ? { data, diagnostics: [], ok: true as const }
          : {
              diagnostics:
                code === undefined
                  ? []
                  : [{ code, message: 'Host detail', severity: 'error' as const }],
              ok: false as const,
            },
      );
    },
  };
}

/*** Dispatch authored events through Runtime with retained state and result slots. */
function createHost(initial: Record<string, BindingValue>, accepts = true, code?: string) {
  const recorder = createRecorder(accepts, code);
  const registry = runtime.createRuntimeActionRegistry();
  const slots = new Map<string, BindingValue | undefined>();
  const stateAdapter = runtime.createRuntimeMemoryStateAdapter({
    initialState: { [PREFIX]: initial },
  });
  let operation: object = { errorMessage: '', nodeId: '', status: 'idle' };
  const executeCapability = runtime.composeRuntimeCapabilityExecutor({
    apiCapabilityExecutor: recorder.execute,
    stateAdapter,
  });

  return {
    calls: recorder.calls,
    read(path: string): unknown {
      const result = stateAdapter.get(`${PREFIX}.${path}`);
      return result.ok ? result.data : undefined;
    },
    prop(componentId: string, prop: string): unknown {
      const binding = new Map(Object.entries(dataBindings)).get(componentId);
      const expression = new Map(Object.entries(binding?.props ?? {})).get(prop)?.value;
      if (expression === undefined) throw new Error(`Missing ${componentId}.${prop} binding.`);
      return runtime.resolveRuntimeBindingExpressionSync(expression, {
        context: { runtime: { eventOperation: operation } },
        resultSlots: Object.fromEntries(slots),
        stateAdapter,
      });
    },
    dispatch: (componentId: string, eventName = 'press', payload = {}, type = 'button.press') =>
      registry.dispatchComponentEvent({
        dataBindings,
        event: { payload, sourceNodeId: componentId, type },
        eventName,
        executeCapability,
        apis: manifest.infra.apis ?? {},
        eventOperationLifecycle: runtime.createRuntimeEventOperationLifecycle((next) => {
          operation = next;
        }),
        node: { id: componentId, type: 'Button' } satisfies UiNode,
        resultSlots: Object.fromEntries(slots),
        stateAdapter,
        writeResultSlot: (slot, value) => slots.set(slot, value),
      }),
  };
}

const civil = { date: '2027-03-15', time: '10:30' };

test('Scheduling sends the civil date, time, and workspace zone without a UTC instant', async () => {
  const host = createHost({ draft: savedDraft(), schedule: civil });

  await host.dispatch('schedule-confirm');

  expect(host.calls[0]).toEqual({
    capability: SCHEDULE,
    input: {
      destinationIndex: 0,
      draftId: 'draft-1',
      localDate: '2027-03-15',
      localTime: '10:30',
      revision: 3,
      timeZone: 'Europe/Zurich',
    },
  });
  expect(host.prop('composer-publication-status', 'text')).toBe(
    'Awaiting approval. Not published yet.',
  );
});

test('The selected workspace zone drives the Calendar, the zone label, and the request', async () => {
  const host = createHost({ draft: savedDraft(), schedule: civil });

  expect(host.prop('calendar-schedule', 'timeZone')).toBe('Europe/Zurich');
  await host.dispatch(
    'workspace-timezone',
    'valueChange',
    { value: 'America/New_York' },
    'select.valueChange',
  );

  expect(host.prop('workspace-timezone', 'value')).toBe('America/New_York');
  expect(host.prop('calendar-schedule', 'timeZone')).toBe('America/New_York');
  expect(host.prop('composer-schedule-time-zone', 'text')).toBe('Time zone: America/New_York');
  await host.dispatch('schedule-confirm');
  expect(host.calls[0]?.input).toMatchObject({ localTime: '10:30', timeZone: 'America/New_York' });
});

test('Publish now needs no date or time', async () => {
  const host = createHost({ draft: savedDraft(), publish: { mode: 'now' } });

  expect(host.prop('composer-publish-now', 'disabled')).toBe(false);
  await host.dispatch('composer-publish-now');

  expect(host.calls[0]).toEqual({
    capability: PUBLISH,
    input: { destinationIndex: 0, draftId: 'draft-1', revision: 3 },
  });
});

test('Scheduling stays unavailable until both date and time are chosen', () => {
  const missing: Record<string, BindingValue>[] = [{}, { date: civil.date }, { time: civil.time }];
  for (const schedule of missing) {
    const host = createHost({ draft: savedDraft(), schedule });
    expect(host.prop('schedule-confirm', 'disabled')).toBe(true);
    expect(host.prop('composer-requirements', 'text')).toBe('Choose a date and time to schedule.');
  }
});

test('The schedule operation declares exactly the host codes', () => {
  const operations = manifest.infra.apis?.['social-manager']?.endpoints.social?.operations ?? {};

  expect(operations['projects.social.publications.schedule']?.validationError).toEqual({
    codePath: 'error.code',
    codes: [
      'invalid_local_time',
      'invalid_time_zone',
      'nonexistent_local_time',
      'ambiguous_local_time',
      'past_local_time',
    ],
  });
});

test('Each declared rejection is explained and keeps the draft, zone, and status', async () => {
  const messages = {
    ambiguous_local_time:
      'This time occurs twice in America/New_York because the clocks are set back. Choose a time outside the repeated period.',
    invalid_local_time: 'This date or time is not valid. Choose the date and time again.',
    invalid_time_zone:
      'The time zone America/New_York is not supported. Choose another workspace time zone.',
    nonexistent_local_time:
      'This time does not exist in America/New_York because the clocks skip it. Choose another time.',
    past_local_time:
      'This time has already passed in America/New_York. Choose a future date and time.',
  };

  for (const [code, message] of Object.entries(messages)) {
    const draft = savedDraft();
    const publication = { key: 'earlier', status: 'waiting_for_approval' };
    const host = createHost({ draft, publication, schedule: civil }, false, code);
    await host.dispatch(
      'workspace-timezone',
      'valueChange',
      { value: 'America/New_York' },
      'select.valueChange',
    );

    await host.dispatch('schedule-confirm');

    expect(host.prop('composer-publication-status', 'text')).toBe(message);
    expect(host.read('draft')).toEqual(draft);
    expect(host.read('schedule')).toEqual(civil);
    expect(host.read('publication.status')).toBe(publication.status);
    expect(host.prop('workspace-timezone', 'value')).toBe('America/New_York');
  }
});

test('Unknown and undeclared failures keep the generic feedback', async () => {
  for (const code of [undefined, 'invalid_publication_request']) {
    const draft = savedDraft();
    const host = createHost({ draft, schedule: civil }, false, code);

    await host.dispatch('schedule-confirm');

    expect(host.calls).toHaveLength(1);
    expect(host.prop('composer-publication-status', 'text')).toBe(GENERIC_FAILURE);
    expect(host.read('draft')).toEqual(draft);
  }
});

test('A declared code is not exposed for an operation that does not declare it', async () => {
  const host = createHost(
    { draft: savedDraft(), publish: { mode: 'now' } },
    false,
    'past_local_time',
  );

  await host.dispatch('composer-publish-now');

  expect(host.prop('composer-publication-status', 'text')).toBe(GENERIC_FAILURE);
});
