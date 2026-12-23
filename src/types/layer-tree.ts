import type {
  AppManifest,
  BindingInputMap,
  ComponentDataBindingRegistry,
  UiNode,
} from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';

/*** One host capability and the request context it requires beside the composed input. */
export interface AnkhLayerTreeRequest {
  readonly capability: Capability['id'];
  readonly input?: BindingInputMap;
}

export interface CreateAnkhLayerTreeInput {
  /*** Host-owned expansion, addressed by canonical node identity. */
  readonly expandedIds: readonly string[];
  /*** Receives the next `expandedIds`. */
  readonly expansion: AnkhLayerTreeRequest;
  readonly manifest: AppManifest;
  readonly screenId: string;
  /*** Host-owned selection, addressed by canonical node identity. */
  readonly selectedIds: readonly string[];
  /*** Receives the next `selectedIds`. */
  readonly selection: AnkhLayerTreeRequest;
  /*** Authority that applies `MoveManifestUiNodeInput`. */
  readonly move?: AnkhLayerTreeRequest;
  /*** Authority that applies `RemoveManifestUiNodeInput`. */
  readonly remove?: AnkhLayerTreeRequest;
}

export type AnkhLayerTreeOperation = {
  readonly operation: 'moveDown' | 'moveUp' | 'remove';
} & (
  | { readonly availability: 'available' }
  | { readonly availability: 'unavailable'; readonly reason: string }
);

export type AnkhLayerTree = {
  readonly bindings: ComponentDataBindingRegistry;
  readonly node: UiNode;
  readonly operations: readonly AnkhLayerTreeOperation[];
} & (
  | { readonly availability: 'available' }
  | { readonly availability: 'unavailable'; readonly reason: string }
);
