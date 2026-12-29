import type {
  BindingExpression,
  ComponentDataBindingRegistry,
  ScreenDataLoaderDefinition,
  ScreenSpec,
  UiNode,
} from '@ankhorage/contracts';

/** One block of a scientific screen with its bindings and the collections it reads. */
export interface ScienceSection {
  readonly nodes: readonly UiNode[];
  readonly bindings?: ComponentDataBindingRegistry;
  readonly lists?: readonly RecordList[];
}

/** One collection read through the declared `list` operation into a local result slot. */
export interface RecordList {
  readonly loader: ScreenDataLoaderDefinition;
  readonly rows: BindingExpression;
}

/** One authored input whose value becomes the request field of the same name. */
export interface FormField {
  /** Request field; a dot nests it, for example `calibration.reference`. */
  readonly name: string;
  readonly label: string;
  readonly placeholder?: string;
  readonly multiline?: boolean;
  /** Present for a selection; absent for free text. */
  readonly options?: BindingExpression;
}

/** A composed scientific screen with the bindings of its nodes. */
export interface ScienceScreen {
  readonly screen: ScreenSpec;
  readonly bindings: ComponentDataBindingRegistry;
}

/** A route that a later composition task may register in the application navigator. */
export interface ScienceRoute {
  readonly name: string;
  readonly path: string;
  readonly expoRouterPath: string;
  readonly label: string;
  readonly screenId: string;
}
