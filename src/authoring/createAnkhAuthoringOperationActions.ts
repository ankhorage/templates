import type { ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';
import { withOwnProperty } from '@ankhorage/utility/object';

import type {
  AnkhAuthoringManifestMutationOperation,
  AnkhAuthoringMutationActions,
  AnkhAuthoringMutationCapabilities,
  AnkhAuthoringMutationContext,
  AnkhAuthoringOperationActionConfiguration,
} from '../types/ankh-authoring.js';

type AuthoringActionSurface = 'bindings' | 'properties' | 'screens';

interface AuthoringActionInput {
  readonly mutationActions?: AnkhAuthoringMutationActions;
  readonly mutationCapabilities?: AnkhAuthoringMutationCapabilities;
  readonly mutationContext?: AnkhAuthoringMutationContext;
}

interface AuthoringActionProjections {
  readonly bindings: boolean;
  readonly properties: boolean;
  readonly screens: boolean;
}

interface OperationDefinition {
  readonly operation: AnkhAuthoringManifestMutationOperation;
  readonly surface: AuthoringActionSurface;
  readonly action: (
    actions: AnkhAuthoringMutationActions | undefined,
  ) => AnkhAuthoringMutationActions[keyof AnkhAuthoringMutationActions] | undefined;
  readonly capability: (
    capabilities: AnkhAuthoringMutationCapabilities | undefined,
  ) => Capability['id'] | undefined;
}

const OPERATION_DEFINITIONS = [
  {
    action: (actions) => actions?.screenUpsert,
    capability: (capabilities) => capabilities?.screenUpsert,
    operation: 'screenUpsert',
    surface: 'screens',
  },
  {
    action: (actions) => actions?.screenRemove,
    capability: (capabilities) => capabilities?.screenRemove,
    operation: 'screenRemove',
    surface: 'screens',
  },
  {
    action: (actions) => actions?.instancePropertyUpdate,
    capability: (capabilities) => capabilities?.instancePropertyUpdate,
    operation: 'instancePropertyUpdate',
    surface: 'properties',
  },
  {
    action: (actions) => actions?.bindingPropUpsert,
    capability: (capabilities) => capabilities?.bindingPropUpsert,
    operation: 'bindingPropUpsert',
    surface: 'bindings',
  },
  {
    action: (actions) => actions?.bindingPropRemove,
    capability: (capabilities) => capabilities?.bindingPropRemove,
    operation: 'bindingPropRemove',
    surface: 'bindings',
  },
  {
    action: (actions) => actions?.bindingEventAppend,
    capability: (capabilities) => capabilities?.bindingEventAppend,
    operation: 'bindingEventAppend',
    surface: 'bindings',
  },
  {
    action: (actions) => actions?.bindingEventRemove,
    capability: (capabilities) => capabilities?.bindingEventRemove,
    operation: 'bindingEventRemove',
    surface: 'bindings',
  },
  {
    action: (actions) => actions?.bindingEventMove,
    capability: (capabilities) => capabilities?.bindingEventMove,
    operation: 'bindingEventMove',
    surface: 'bindings',
  },
] as const satisfies readonly OperationDefinition[];

/*** Compose direct controls only from exact host operation inputs and an explicit host capability context. */
export function createAnkhAuthoringOperationActions(
  input: AuthoringActionInput,
  projections: AuthoringActionProjections,
): {
  readonly bindings: ComponentDataBindingRegistry;
  readonly nodes: Readonly<Record<AuthoringActionSurface, readonly UiNode[]>>;
  readonly operations: readonly AnkhAuthoringOperationActionConfiguration[];
} {
  const actions = OPERATION_DEFINITIONS.map((definition) =>
    createOperationAction(definition, input, projections),
  );
  return {
    bindings: actionBindings(actions),
    nodes: actionNodes(actions),
    operations: actions.map(
      ({ node: _node, binding: _binding, surface: _surface, ...operation }) => operation,
    ),
  };
}

/*** Build one operation-specific invocation without interpreting or authorizing the host request. */
function createOperationAction(
  definition: OperationDefinition,
  input: AuthoringActionInput,
  projections: AuthoringActionProjections,
): OperationAction {
  const action = definition.action(input.mutationActions);
  const capability = definition.capability(input.mutationCapabilities);
  if (action === undefined)
    return unavailableOperation(
      definition,
      'The host has not supplied this operation-specific request input.',
    );
  if (capability === undefined)
    return unavailableOperation(
      definition,
      'The host has not supplied the matching manifest mutation capability.',
    );
  if (input.mutationContext === undefined)
    return unavailableOperation(
      definition,
      'The host has not supplied capability context for this operation.',
    );
  if (!projections[definition.surface])
    return unavailableOperation(
      definition,
      'The owner has not supplied the corresponding projected authoring surface.',
    );
  const node: UiNode = { id: action.id, type: 'Button', props: { children: action.label } };
  return {
    availability: 'available',
    binding: {
      componentId: action.id,
      componentType: 'Button',
      events: {
        press: [
          {
            target: {
              capability,
              input: { ...input.mutationContext.input, ...action.input },
            },
          },
        ],
      },
    },
    node,
    operation: definition.operation,
    surface: definition.surface,
  };
}

/*** Retain unavailable operations as explicit configuration rather than emitting nonfunctional controls. */
function unavailableOperation(definition: OperationDefinition, reason: string): OperationAction {
  return {
    availability: 'unavailable',
    operation: definition.operation,
    reason,
    surface: definition.surface,
  };
}

/*** Retain action bindings only for controls that passed every host and owner precondition. */
function actionBindings(actions: readonly OperationAction[]): ComponentDataBindingRegistry {
  return actions.reduce(
    (bindings, action) =>
      action.binding === undefined || action.node === undefined
        ? bindings
        : withOwnProperty(bindings, action.node.id, action.binding),
    {},
  );
}

/*** Group rendered action controls by the supplied authoring surface that owns them. */
function actionNodes(
  actions: readonly OperationAction[],
): Readonly<Record<AuthoringActionSurface, readonly UiNode[]>> {
  return {
    bindings: actionsForSurface(actions, 'bindings'),
    properties: actionsForSurface(actions, 'properties'),
    screens: actionsForSurface(actions, 'screens'),
  };
}

/*** Select controls for one surface without representing unavailable operations as nodes. */
function actionsForSurface(
  actions: readonly OperationAction[],
  surface: AuthoringActionSurface,
): readonly UiNode[] {
  return actions.flatMap((action) =>
    action.surface === surface && action.node ? [action.node] : [],
  );
}

interface OperationAction extends AnkhAuthoringOperationActionConfiguration {
  readonly surface: AuthoringActionSurface;
  readonly binding?: ComponentDataBindingRegistry[string];
  readonly node?: UiNode;
}
