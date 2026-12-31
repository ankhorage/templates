import type { AppManifest, MediaAsset, UiNode } from '@ankhorage/contracts';
import type { StructureMutation } from '@ankhorage/structure';

export type ManifestThemeMutationDiagnosticCode =
  | 'identity-changing-mutation'
  | 'invalid-color-reference'
  | 'invalid-manifest'
  | 'invalid-mutation'
  | 'missing-theme'
  | 'out-of-scope-mutation'
  | 'structure-mutation-rejected';

export interface ManifestThemeMutationDiagnostic {
  readonly code: ManifestThemeMutationDiagnosticCode;
  readonly message: string;
}

/*** Resolved Structure mutation payload emitted by ZORA for one manifest ThemeConfig projection. */
export interface ApplyManifestThemeMutationInput {
  readonly mutation: StructureMutation;
  readonly themeId: string;
}

/***
 * Resolved input of one Theme projection event: the flat Structure mutation whose `path` is relative
 * to the projected descriptor, the canonical theme identity, and the ThemeConfig path of that
 * descriptor. Host-supplied context fields arrive beside these and stay host-owned.
 */
export type AnkhAuthoringThemeMutationRequest = StructureMutation & {
  readonly pathPrefix: readonly string[];
  readonly themeId: string;
};

export type ApplyManifestThemeMutationResult =
  | {
      readonly diagnostics: readonly [];
      readonly manifest: AppManifest;
      readonly status: 'updated';
    }
  | {
      readonly diagnostics: readonly ManifestThemeMutationDiagnostic[];
      readonly status: 'rejected';
    };

export type ManifestScreenMutationDiagnosticCode =
  | 'identity-changing-mutation'
  | 'invalid-manifest'
  | 'invalid-mutation'
  | 'missing-screen'
  | 'out-of-scope-mutation'
  | 'structure-mutation-rejected';

export interface ManifestScreenMutationDiagnostic {
  readonly code: ManifestScreenMutationDiagnosticCode;
  readonly message: string;
}

/*** Resolved Structure mutation for one manifest screen, with its path relative to ScreenSpec. */
export interface ApplyManifestScreenMutationInput {
  readonly mutation: StructureMutation;
  readonly screenId: string;
}

/***
 * Resolved input of one screen-detail projection event: the flat Structure mutation whose `path` is
 * relative to the projected descriptor, the immutable screen identity, and the ScreenSpec path of that
 * descriptor. Host-supplied context fields arrive beside these and stay host-owned.
 */
export type AnkhAuthoringScreenMutationRequest = StructureMutation & {
  readonly pathPrefix: readonly string[];
  readonly screenId: string;
};

export type ApplyManifestScreenMutationResult =
  | {
      readonly diagnostics: readonly [];
      readonly manifest: AppManifest;
      readonly status: 'updated';
    }
  | {
      readonly diagnostics: readonly ManifestScreenMutationDiagnostic[];
      readonly status: 'rejected';
    };

export type ManifestUiNodeAuthoringDiagnosticCode =
  | 'ambiguous-node'
  | 'bound-property'
  | 'duplicate-node-id'
  | 'invalid-color-reference'
  | 'invalid-index'
  | 'invalid-manifest'
  | 'invalid-property-value'
  | 'missing-node'
  | 'missing-screen'
  | 'non-instance-property'
  | 'unknown-component'
  | 'unknown-property'
  | 'unsupported-placement';

export interface ManifestUiNodeAuthoringDiagnostic {
  readonly code: ManifestUiNodeAuthoringDiagnosticCode;
  readonly message: string;
  readonly nodeId: string;
  readonly path?: string;
}

export interface ResolvedManifestUiNode {
  readonly node: UiNode;
  readonly path: string;
  readonly screenId: string;
}

export type ResolveManifestUiNodeResult =
  | {
      readonly diagnostics: readonly [];
      readonly resolved: ResolvedManifestUiNode;
      readonly status: 'resolved';
    }
  | {
      readonly diagnostics: readonly ManifestUiNodeAuthoringDiagnostic[];
      readonly status: 'rejected';
    };

export interface UpdateManifestUiNodePropertyInput {
  readonly nodeId: string;
  readonly property: string;
  readonly value: unknown;
  readonly screenId?: string;
}

export type UpdateManifestUiNodePropertyResult =
  | {
      readonly diagnostics: readonly [];
      readonly manifest: AppManifest;
      readonly resolved: ResolvedManifestUiNode;
      readonly status: 'updated';
    }
  | {
      readonly diagnostics: readonly ManifestUiNodeAuthoringDiagnostic[];
      readonly status: 'rejected';
    };

/***
 * Insertion of one explicitly supplied node. `index` addresses the parent's default children, or the
 * named `slot` when given.
 */
export interface InsertManifestUiNodeInput {
  readonly index: number;
  readonly node: UiNode;
  readonly parentId: string;
  readonly screenId?: string;
  readonly slot?: string;
}

/***
 * Move of one node within its screen. `index` addresses the destination list as it is after the node
 * has been taken out of its current position.
 */
export interface MoveManifestUiNodeInput {
  readonly index: number;
  readonly nodeId: string;
  readonly parentId: string;
  readonly screenId?: string;
  readonly slot?: string;
}

export interface RemoveManifestUiNodeInput {
  readonly nodeId: string;
  readonly screenId?: string;
}

export type ManifestUiNodeTreeMutationResult =
  | {
      readonly diagnostics: readonly [];
      readonly manifest: AppManifest;
      readonly status: 'updated';
    }
  | {
      readonly diagnostics: readonly ManifestUiNodeAuthoringDiagnostic[];
      readonly status: 'rejected';
    };

export type ScreenAuthoringResult<TManifest extends Pick<AppManifest, 'screens'>> =
  | { readonly manifest: TManifest; readonly ok: false }
  | { readonly manifest: TManifest; readonly ok: true };

export type MediaAssetUsage =
  | { readonly componentId: string; readonly kind: 'binding'; readonly path: string }
  | { readonly kind: 'navigator' | 'splash-screen'; readonly path: string }
  | {
      readonly kind: 'node';
      readonly nodeId: string;
      readonly propertyPath: string;
      readonly screenId: string;
    };

export type MediaAssetRemovalResult =
  | { readonly manifest: AppManifest; readonly ok: true }
  | {
      readonly ok: false;
      readonly reason: 'in-use' | 'not-found';
      readonly usages: readonly MediaAssetUsage[];
    };

export type UrlMediaRegistrationResult =
  | { readonly asset: MediaAsset; readonly manifest: AppManifest; readonly ok: true }
  | { readonly error: 'invalid-url'; readonly ok: false };

export type UrlMediaAssetResult =
  | { readonly asset: MediaAsset; readonly ok: true }
  | { readonly error: 'invalid-url'; readonly ok: false };

/*** One master-detail projection request with the route-name path of the Stack it edits. */
export type AnkhAuthoringMasterDetailMutationRequest = StructureMutation & {
  readonly navigatorPath: readonly string[];
};

export interface ApplyManifestMasterDetailMutationInput {
  readonly mutation: StructureMutation;
  readonly navigatorPath: readonly string[];
}

export interface ManifestMasterDetailMutationDiagnostic {
  readonly code:
    | 'invalid-manifest'
    | 'invalid-mutation'
    | 'missing-stack'
    | 'out-of-scope-mutation'
    | 'structure-mutation-rejected';
  readonly message: string;
}

export type ApplyManifestMasterDetailMutationResult =
  | {
      readonly diagnostics: readonly [];
      readonly manifest: AppManifest;
      readonly status: 'updated';
    }
  | {
      readonly diagnostics: readonly ManifestMasterDetailMutationDiagnostic[];
      readonly status: 'rejected';
    };
