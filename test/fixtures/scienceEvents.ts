import type { SerializableValue, StateAdapter } from '@ankhorage/contracts';
import {
  composeRuntimeCapabilityExecutor,
  createRuntimeEventOperationLifecycle,
  createRuntimeMemoryStateAdapter,
  dispatchRuntimeComponentEvent,
  resolveRuntimeBindingExpressionSync,
  type RuntimeEventOperationState,
} from '@ankhorage/runtime';

import createScientificSamplingFeature from '../../src/templates/categories/business-productivity/urban-water-monitor/features/scientific-sampling/createScientificSamplingFeature.js';

const feature = createScientificSamplingFeature();

/** Dispatch one authored event against a fake service and record what it receives. */
export async function dispatchScienceEventAsync(args: {
  readonly nodeId: string;
  readonly accept?: boolean;
  readonly data?: SerializableValue;
  readonly forms?: Record<string, SerializableValue>;
  readonly payload?: object;
  readonly selected?: Record<string, SerializableValue>;
  readonly type?: string;
}) {
  const stateAdapter: StateAdapter = createRuntimeMemoryStateAdapter({
    initialState: { uwmSampling: { forms: args.forms ?? {}, selected: args.selected ?? {} } },
  });
  const calls: { readonly capability: string; readonly input: unknown }[] = [];
  const statuses: RuntimeEventOperationState[] = [];
  const event = {
    type: args.type ?? 'button.press',
    sourceNodeId: args.nodeId,
    payload: args.payload ?? {},
  };
  await dispatchRuntimeComponentEvent({
    node: { id: args.nodeId, type: 'Button' },
    event,
    dataBindings: feature.dataBindings,
    stateAdapter,
    eventOperationLifecycle: createRuntimeEventOperationLifecycle((state) => statuses.push(state)),
    executeCapability: composeRuntimeCapabilityExecutor({
      stateAdapter,
      apiCapabilityExecutor: ({ capability, input }) => {
        calls.push({ capability, input });
        return Promise.resolve(
          args.accept === false
            ? { ok: false, diagnostics: [] }
            : { ok: true, data: args.data ?? { data: [] }, diagnostics: [] },
        );
      },
    }),
  });
  const read = (path: string) => {
    const result = stateAdapter.get(path);
    return result.ok ? result.data : undefined;
  };
  return { calls, statuses, read };
}

/** Resolve one bound status line for an operation state. */
export function resolveScienceText(id: string, state: RuntimeEventOperationState | undefined) {
  const expression = new Map(Object.entries(feature.dataBindings)).get(id)?.props?.text?.value;
  if (expression === undefined) return undefined;
  return resolveRuntimeBindingExpressionSync(expression, {
    context: { runtime: { eventOperation: state } },
  });
}
