import type { BindingExpression, ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';

/** One form control bound to a session state draft. */
export type UwmDraftField =
  | { readonly id: string; readonly draft: string; readonly placeholder: string }
  | {
      readonly id: string;
      readonly draft: string;
      readonly label: string;
      readonly options: readonly { readonly value: string; readonly label: string }[];
    };

/** Nodes of one screen section with the bindings of their components. */
export interface UwmSection {
  readonly nodes: readonly UiNode[];
  readonly dataBindings: ComponentDataBindingRegistry;
}

/** A button that runs one action and stays disabled while its inputs are incomplete. */
export interface UwmActionButton {
  readonly id: string;
  readonly label: string;
  readonly disabled: BindingExpression;
}
