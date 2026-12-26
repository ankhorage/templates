import type { AppManifest, ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';

/** The screens, routes and bindings of the data exchange feature, ready to compose into the app. */
export interface DataExchangeFeature {
  readonly screens: AppManifest['screens'];
  readonly routes: AppManifest['navigator']['routes'];
  readonly dataBindings: ComponentDataBindingRegistry;
}

/** One record list of a screen: its nodes, its screen loader and the bindings that fill them. */
export interface RecordSection {
  readonly nodes: readonly UiNode[];
  readonly loader: { readonly capability: `${string}.${string}`; readonly result: string };
  readonly dataBindings: ComponentDataBindingRegistry;
}
