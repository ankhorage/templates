import type { BindingInputMap, ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';

/*** Owner-supplied identity and destination of the node a picker selection inserts. */
export interface AnkhComponentPickerPlacement {
  readonly index: number;
  readonly nodeId: string;
  readonly parentId: string;
  readonly screenId: string;
  readonly slot?: string;
}

/*** One host capability and the request context it requires beside the composed input. */
export interface AnkhComponentPickerRequest {
  readonly capability: Capability['id'];
  readonly input?: BindingInputMap;
}

export interface CreateAnkhComponentPickerInput {
  /*** Current query and the host capability that receives its next `value`. */
  readonly search: AnkhComponentPickerRequest & { readonly value: string };
  /*** Authority that applies `InsertManifestUiNodeInput`. */
  readonly mutation?: AnkhComponentPickerRequest;
  readonly placement?: AnkhComponentPickerPlacement;
}

export type AnkhComponentPicker = {
  readonly bindings: ComponentDataBindingRegistry;
  readonly node: UiNode;
} & (
  | { readonly availability: 'available' }
  | { readonly availability: 'unavailable'; readonly reason: string }
);
