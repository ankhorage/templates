import type { ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';

import type { createComponentRecipeProjection } from '../authoring/createComponentRecipeProjection.js';

export interface AnkhAuthoringProjection {
  readonly bindings: ComponentDataBindingRegistry;
  readonly node: UiNode;
}

export interface AnkhAuthoringProjections {
  readonly componentDataBindingRegistry: AnkhAuthoringProjection | undefined;
  readonly componentRecipe: ReturnType<typeof createComponentRecipeProjection> | undefined;
  readonly masterDetail: AnkhAuthoringProjection | undefined | { readonly reason: string };
  readonly media: UiNode | undefined;
  readonly metadata: AnkhAuthoringProjection | undefined;
  readonly requirements: AnkhAuthoringProjection | undefined;
  readonly screenRegistry: AnkhAuthoringProjection | undefined;
  readonly theme: AnkhAuthoringProjection;
  readonly themeColorConfig: AnkhAuthoringProjection | undefined;
  readonly themeColors: readonly [AnkhAuthoringProjection, AnkhAuthoringProjection];
  readonly themeRadii: AnkhAuthoringProjection | undefined;
  readonly themeShadows: AnkhAuthoringProjection | undefined;
  readonly themeSpacing: AnkhAuthoringProjection | undefined;
  readonly themeTypography: AnkhAuthoringProjection | undefined;
  readonly uiNode: AnkhAuthoringProjection | undefined;
}
