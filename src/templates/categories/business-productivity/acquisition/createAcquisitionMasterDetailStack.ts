import type { StackNavigatorNode } from '@ankhorage/contracts';

interface MasterDetailStackInput {
  readonly detailExpoRouterPath: string;
  readonly detailPath: string;
  readonly detailRouteName: string;
  readonly detailScreenId: string;
  readonly masterPath: string;
  readonly masterRouteName: string;
  readonly masterScreenId: string;
}

/*** Create one Stack that pushes the detail route on compact and splits both panes on wider screens. */
export default function createAcquisitionMasterDetailStack(
  input: MasterDetailStackInput,
): StackNavigatorNode {
  return {
    type: 'stack',
    options: { headerShown: false },
    initialRouteName: input.masterRouteName,
    masterDetail: {
      masterRouteName: input.masterRouteName,
      detailRouteName: input.detailRouteName,
      presentation: { compact: 'stack', medium: 'split', expanded: 'split' },
    },
    routes: [
      {
        name: input.masterRouteName,
        path: input.masterPath,
        expoRouterPath: 'index',
        screenId: input.masterScreenId,
      },
      {
        name: input.detailRouteName,
        path: input.detailPath,
        expoRouterPath: input.detailExpoRouterPath,
        screenId: input.detailScreenId,
      },
    ],
  };
}
