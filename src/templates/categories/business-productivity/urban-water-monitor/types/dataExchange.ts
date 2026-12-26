import type { AppManifest, ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';
import type { InternalRestApiDefinition } from '@ankhorage/contracts/data';

/** The screens, routes, bindings and API of the data exchange feature, ready to compose. */
export interface DataExchangeFeature {
  /** The template's database API together with the host operations the screens call. */
  readonly api: InternalRestApiDefinition;
  readonly screens: AppManifest['screens'];
  readonly routes: AppManifest['navigator']['routes'];
  readonly dataBindings: ComponentDataBindingRegistry;
}

/** Nodes of one screen part and the bindings that drive them. */
export interface ScreenPart {
  readonly nodes: readonly UiNode[];
  readonly dataBindings: ComponentDataBindingRegistry;
}

/** One record list of a screen: its nodes, its screen loader and the bindings that fill them. */
export interface RecordSection extends ScreenPart {
  readonly loader: { readonly capability: `${string}.${string}`; readonly result: string };
}
