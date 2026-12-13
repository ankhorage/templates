import type { AppManifest, UiNode } from '@ankhorage/contracts';

export type ManifestUiNodeAuthoringDiagnosticCode =
  | 'ambiguous-node'
  | 'bound-property'
  | 'invalid-manifest'
  | 'invalid-property-value'
  | 'missing-node'
  | 'missing-screen'
  | 'non-instance-property'
  | 'unknown-component'
  | 'unknown-property';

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
