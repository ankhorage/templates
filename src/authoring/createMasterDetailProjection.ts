import type { AppManifest } from '@ankhorage/contracts';
import type {
  MasterDetailRelationship,
  RouteDefinition,
  StackNavigatorNode,
} from '@ankhorage/contracts/navigator';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

import { ANKH_AUTHORING_MASTER_DETAIL_STRUCTURE } from '../constants/ankhAuthoringMasterDetail.js';
import type { AnkhAuthoringProjection } from '../types/ankh-authoring-projections.js';
import type {
  AnkhAuthoringMasterDetailContext,
  AnkhAuthoringMutationCapabilities,
  AnkhAuthoringMutationContext,
  AnkhAuthoringStructurePresentationVariants,
} from '../types/ankh-authoring.js';

import { findStackNavigator } from './findStackNavigator.js';
import { projectAnkhAuthoringStructure } from './projectAnkhAuthoringStructure.js';
import { writeMasterDetail } from './writeMasterDetail.js';

const STACKED = { compact: 'stack', expanded: 'stack', medium: 'stack' } as const;

/***
 * Project the relationship of the host-selected manifest Stack with its sibling screen routes as the
 * only route choices, or say why that Stack cannot hold one. Nothing is projected until the host
 * supplies both the Stack and its state path.
 */
export function createMasterDetailProjection(
  input: MasterDetailProjectionInput,
): AnkhAuthoringProjection | undefined | { readonly reason: string } {
  const { masterDetail: context } = input;
  const { masterDetail: statePath } = input.statePaths;
  if (context === undefined || statePath === undefined) return undefined;
  const { manifest, navigatorPath } = context;
  const stack = findStackNavigator(manifest.navigator, navigatorPath);
  if (stack === undefined) return { reason: 'The navigator path addresses no Stack.' };
  const choices = relationshipChoices(manifest, navigatorPath, stack);
  const [first] = choices;
  const current = stack.masterDetail;
  if (first === undefined && current === undefined) {
    return {
      reason:
        'The Stack has no initial screen route with a sibling screen route that keeps a dynamic detail identity.',
    };
  }
  const capability = input.mutationCapabilities?.masterDetail;
  const editable =
    capability !== undefined && input.mutationContext !== undefined
      ? { capability, context: input.mutationContext }
      : undefined;
  return projectAnkhAuthoringStructure({
    descriptorId: 'StackNavigatorNode.masterDetail',
    idPrefix: 'ankh-master-detail',
    mutationCapability: editable?.capability,
    ...(editable === undefined
      ? {}
      : {
          mutationContext: {
            ...editable.context.input,
            navigatorPath: { kind: 'literal', value: [...navigatorPath] },
          },
        }),
    presentation: presentation(stack, choices),
    presentationVariants: input.structurePresentationVariants?.masterDetail,
    statePath,
    structure: ANKH_AUTHORING_MASTER_DETAIL_STRUCTURE,
    value: current === undefined ? {} : { masterDetail: current },
  });
}

interface MasterDetailProjectionInput {
  readonly statePaths: { readonly masterDetail?: readonly string[] };
  readonly masterDetail?: AnkhAuthoringMasterDetailContext;
  readonly mutationCapabilities?: AnkhAuthoringMutationCapabilities;
  readonly mutationContext?: AnkhAuthoringMutationContext;
  readonly structurePresentationVariants?: AnkhAuthoringStructurePresentationVariants;
}

/*** Offer every stacked relationship the owners accept for this Stack's initial route. */
function relationshipChoices(
  manifest: AppManifest,
  navigatorPath: readonly string[],
  stack: StackNavigatorNode,
): readonly MasterDetailRelationship[] {
  const master = stack.initialRouteName ?? stack.routes[0]?.name;
  if (master === undefined) return [];
  return stack.routes
    .map(({ name }) => ({
      detailRouteName: name,
      masterRouteName: master,
      presentation: { ...STACKED },
    }))
    .filter((choice) => writeMasterDetail(manifest, navigatorPath, choice).ok);
}

/*** Label the controls, restrict the route selects and declare the value the add control writes. */
function presentation(
  stack: StackNavigatorNode,
  choices: readonly MasterDetailRelationship[],
): NonNullable<StructureProjectionInput['presentation']> {
  const [initial] = choices;
  const routeOptions = (names: readonly string[]) =>
    stack.routes.filter(({ name }) => names.includes(name)).map(routeOption);
  return {
    masterDetail: {
      label: 'Master-detail relationship',
      ...(initial === undefined ? {} : { initialValue: toInitialValue(initial) }),
    },
    'masterDetail/detailRouteName': {
      label: 'Detail route',
      options: routeOptions(choices.map(({ detailRouteName }) => detailRouteName)),
    },
    'masterDetail/masterRouteName': {
      label: 'Master route',
      options: routeOptions(choices.map(({ masterRouteName }) => masterRouteName)),
    },
    'masterDetail/presentation': { label: 'Presentation' },
    'masterDetail/presentation/compact': { label: 'Compact' },
    'masterDetail/presentation/expanded': { label: 'Expanded' },
    'masterDetail/presentation/medium': { label: 'Medium' },
  };
}

/*** Label one route choice as the manifest labels it, keeping the route name as its value. */
function routeOption({ label, name }: RouteDefinition) {
  return { label: label ?? name, value: name };
}

/*** Spell the relationship as the plain structure value ZORA writes. */
function toInitialValue({
  detailRouteName,
  masterRouteName,
  presentation: responsive,
}: MasterDetailRelationship) {
  return { detailRouteName, masterRouteName, presentation: { ...responsive } };
}
