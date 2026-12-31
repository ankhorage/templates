import type {
  BindingExpression,
  BindingInvocation,
  ComponentDataBindingRegistry,
  UiNode,
} from '@ankhorage/contracts';

/** One explicitly entered assumption or selected visible scientific record. */
export interface ScienceField {
  readonly name: string;
  readonly label: string;
  readonly required?: boolean;
  readonly source?: {
    readonly resource: string;
    readonly result: string;
    readonly labelField: string;
  };
}

/** A scientific action with a distinct result slot and optional confirmed persistence. */
export interface ScienceAction {
  readonly id: string;
  readonly label: string;
  readonly operation: string;
  readonly result: string;
  readonly body: BindingExpression;
  readonly required: readonly string[];
  readonly requiredContext?: readonly BindingExpression[];
  readonly outputs: readonly { readonly label: string; readonly path: string }[];
  readonly details?: readonly {
    readonly label: string;
    readonly path: string;
    readonly field?: string;
  }[];
  readonly refresh?: BindingInvocation;
}

/** Nodes and bindings composed into an already approved UWM screen. */
export interface ScienceSection {
  readonly nodes: readonly UiNode[];
  readonly bindings: ComponentDataBindingRegistry;
}
