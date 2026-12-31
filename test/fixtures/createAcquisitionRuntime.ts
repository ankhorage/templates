import type { AppManifest, SerializableValue, StateAdapter, UiNode } from '@ankhorage/contracts';
import {
  composeRuntimeCapabilityExecutor,
  createRuntimeActionRegistry,
  createRuntimeMemoryStateAdapter,
  resolveRuntimeBindingExpressionSync,
} from '@ankhorage/runtime';

import { resolveTemplate } from '../../src/index.js';

/** One host call recorded by the fake Acquisition runtime. */
export interface RecordedCall {
  readonly capability: string;
  readonly input: unknown;
}

/** Resolve one bound prop against the current session, result slots and route values. */
function createPropResolver(
  manifest: AppManifest,
  stateAdapter: StateAdapter,
  resultSlots: Record<string, SerializableValue | undefined>,
) {
  return (
    componentId: string,
    prop: string,
    args: {
      readonly context?: Record<string, unknown>;
      readonly route?: SerializableValue;
    } = {},
  ): unknown => {
    const component = Object.entries(manifest.dataBindings ?? {}).find(
      ([id]) => id === componentId,
    );
    const binding = Object.entries(component?.[1].props ?? {}).find(([name]) => name === prop)?.[1];
    if (binding === undefined) throw new Error(`Missing ${prop} binding on ${componentId}.`);
    return resolveRuntimeBindingExpressionSync(binding.value, {
      capabilityValues: args.route === undefined ? {} : { 'navigator.route': args.route },
      ...(args.context === undefined ? {} : { context: args.context }),
      resultSlots,
      stateAdapter,
    });
  };
}

/** Answer one recorded host call, failing it when the responder publishes no data. */
function toCapabilityResult(data: SerializableValue | undefined) {
  return data === undefined
    ? ({ ok: false, diagnostics: [] } as const)
    : ({ ok: true, data, diagnostics: [] } as const);
}

/** Drive authored Acquisition events through the published Runtime with a fake host. */
export function createAcquisitionRuntime(
  respond: (call: RecordedCall) => SerializableValue | undefined = () => [],
) {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const stateAdapter = createRuntimeMemoryStateAdapter({ initialState: { acquisition: {} } });
  const registry = createRuntimeActionRegistry();
  const calls: RecordedCall[] = [];
  const resultSlots: Record<string, SerializableValue | undefined> = {};
  const executeCapability = composeRuntimeCapabilityExecutor({
    stateAdapter,
    apiCapabilityExecutor: ({ capability, input }) => {
      const call = { capability, input };
      calls.push(call);
      return Promise.resolve(toCapabilityResult(respond(call)));
    },
  });

  /** Dispatch one authored event of a bound component. */
  const dispatch = async (
    componentId: string,
    eventName: string,
    type: string,
    payload: object = {},
    context?: Record<string, unknown>,
  ) => {
    const node: UiNode = { id: componentId, type: 'View' };
    await registry.dispatchComponentEvent({
      ...(manifest.infra.apis === undefined ? {} : { apis: manifest.infra.apis }),
      ...(context === undefined ? {} : { context }),
      dataBindings: manifest.dataBindings ?? {},
      event: { type, sourceNodeId: componentId, payload },
      eventName,
      executeCapability: async (args) => {
        if (args.capability.startsWith('navigator.')) {
          calls.push({ capability: args.capability, input: args.input });
          return { ok: true, data: null, diagnostics: [] };
        }
        return executeCapability(args);
      },
      node,
      resultSlots,
      stateAdapter,
      writeResultSlot: (slot, value) => {
        Object.assign(resultSlots, { [slot]: value });
      },
    });
  };

  const resolve = createPropResolver(manifest, stateAdapter, resultSlots);
  return { calls, dispatch, manifest, resolve, resultSlots, stateAdapter };
}
