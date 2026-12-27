import type { ComponentDataBindingRegistry, ScreenSpec } from '@ankhorage/contracts';

/** One feature-local screen with the bindings of its components. */
export interface UwmFeatureScreen {
  readonly screen: ScreenSpec;
  readonly dataBindings: ComponentDataBindingRegistry;
}
