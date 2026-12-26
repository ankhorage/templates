import type {
  ApiDefinitionRegistry,
  ComponentDataBindingRegistry,
  EventBinding,
  MediaAsset,
  MediaAssetKind,
  PropBinding,
  ThemeConfig,
  UiNode,
} from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';
import type { StructureMutation, StructureValue } from '@ankhorage/structure';

import type {
  AnkhAuthoringManifestMutationOperation,
  AnkhAuthoringMutationCapabilities,
  AnkhAuthoringMutationContext,
} from './ankh-authoring.js';
import type { CreateBlankScreenInput } from './component-authoring.js';

/***
 * Host-owned draft state edited before an operation request is submitted.
 *
 * The host capability receives ZORA's Structure mutations together with `draftPath`, `nodeId`,
 * `screenId` and the edited identity, applies them with `applyAnkhAuthoringDraftMutation`, stores
 * the returned value at `draftPath`, and supplies the drafts again. Templates never stores a draft.
 */
export interface AnkhAuthoringDraftContext {
  readonly capability: Capability['id'];
  /*** Runtime state path exposing `properties`, `propBindings` and `eventBindings` drafts. */
  readonly statePath: readonly string[];
  readonly eventBindings?: Readonly<Record<string, EventBinding>>;
  readonly propBindings?: Readonly<Record<string, PropBinding>>;
  readonly properties?: Readonly<Record<string, unknown>>;
}

/*** Canonical target and host inputs required to compose property and binding controls for `uiNode`. */
export interface AnkhAuthoringInputContext {
  readonly screenId: string;
  /*** Owner catalogs from which Runtime binding metadata derives selectable event targets. */
  readonly bindingCapabilities?: {
    readonly apis: ApiDefinitionRegistry;
    readonly capabilities: readonly Capability[];
  };
  readonly draft?: AnkhAuthoringDraftContext;
  /*** State paths the host can actually be read from; no state read is offered without them. */
  readonly stateSources?: readonly AnkhAuthoringStateSource[];
}

/*** One readable host state path and the label it is chosen by. */
export interface AnkhAuthoringStateSource {
  readonly label: string;
  readonly path: string;
}

/*** Draft collection of `AnkhAuthoringDraftContext` edited by one control. */
export type AnkhAuthoringDraftSection = 'eventBindings' | 'propBindings' | 'properties';

/***
 * Resolved input of one draft event: the flat Structure mutation whose `path` is relative to the
 * drafted value, and the canonical identity of that value. Exactly the name matching the draft
 * section is read; host-supplied context fields arrive beside these and stay host-owned.
 */
export type AnkhAuthoringDraftMutationRequest = StructureMutation & {
  readonly draftPath: readonly string[];
  readonly nodeId: string;
  readonly screenId: string;
  readonly eventName?: string;
  readonly property?: string;
  readonly propName?: string;
};

/*** One emitted draft mutation with the same owner values the controls were composed from. */
export interface ApplyAnkhAuthoringDraftMutationInput {
  readonly authoringInputs: AnkhAuthoringInputContext;
  readonly componentDataBindingRegistry: ComponentDataBindingRegistry;
  readonly request: AnkhAuthoringDraftMutationRequest;
  readonly uiNode: UiNode;
  /*** Theme the controls were composed with; without it no swatch reference can be resolved. */
  readonly theme?: ThemeConfig;
}

/*** The next value for the host to store at the request's `draftPath`, or why nothing changed. */
export type ApplyAnkhAuthoringDraftMutationResult =
  | { readonly reason: string; readonly status: 'rejected' }
  | { readonly status: 'updated'; readonly value: StructureValue };

/***
 * Host-owned URL registration draft. The host capability receives ZORA's Structure mutations with
 * `draftPath`, applies them with `applyAnkhMediaDraftMutation`, and supplies the value again.
 */
export interface AnkhAuthoringMediaDraftContext {
  readonly capability: Capability['id'];
  /*** Runtime state path exposing `value`. */
  readonly statePath: readonly string[];
  readonly value: AnkhAuthoringMediaDraft;
}

/*** Values of one URL media registration before it is submitted. */
export interface AnkhAuthoringMediaDraft {
  readonly kind: MediaAssetKind;
  readonly name: string;
  readonly url: string;
}

/*** One emitted media draft mutation with the draft its controls were composed from. */
export interface ApplyAnkhMediaDraftMutationInput {
  readonly draft: AnkhAuthoringMediaDraftContext;
  readonly request: StructureMutation & { readonly draftPath: readonly string[] };
}

/*** The next media draft for the host to store, or why nothing changed. */
export type ApplyAnkhMediaDraftMutationResult =
  | { readonly reason: string; readonly status: 'rejected' }
  | { readonly status: 'updated'; readonly value: StructureValue };

/***
 * Host-owned blank screen draft. The host capability receives ZORA's Structure mutations with
 * `draftPath`, applies them with `applyAnkhScreenDraftMutation`, and supplies the value again.
 */
export interface AnkhAuthoringScreenDraftContext {
  readonly capability: Capability['id'];
  /*** Runtime state path exposing `value`. */
  readonly statePath: readonly string[];
  readonly value: CreateBlankScreenInput;
}

/*** One emitted screen draft mutation with the draft its controls were composed from. */
export interface ApplyAnkhScreenDraftMutationInput {
  readonly draft: AnkhAuthoringScreenDraftContext;
  readonly request: StructureMutation & { readonly draftPath: readonly string[] };
}

/*** The next screen draft for the host to store, or why nothing changed. */
export type ApplyAnkhScreenDraftMutationResult =
  | { readonly reason: string; readonly status: 'rejected' }
  | { readonly status: 'updated'; readonly value: StructureValue };

/*** Availability of one control, identified by operation, property, event or media name and index. */
export interface AnkhAuthoringInputConfiguration {
  readonly availability: 'available' | 'unavailable';
  readonly operation:
    | 'mediaImport'
    | 'mediaRemove'
    | 'mediaReplace'
    | 'mediaUrlRegister'
    | 'screenCreate'
    | AnkhAuthoringManifestMutationOperation;
  readonly index?: number;
  readonly name?: string;
  readonly reason?: string;
}

/*** Selected node and owner values shared by every composed input. */
export interface AnkhAuthoringInputTarget {
  readonly bindingCapabilities: AnkhAuthoringInputContext['bindingCapabilities'];
  readonly draft: AnkhAuthoringDraftContext | undefined;
  readonly mutationCapabilities: AnkhAuthoringMutationCapabilities | undefined;
  readonly mutationContext: AnkhAuthoringMutationContext | undefined;
  readonly node: UiNode;
  readonly registry: ComponentDataBindingRegistry;
  readonly screenId: string;
  readonly stateSources: AnkhAuthoringInputContext['stateSources'];
  readonly theme: ThemeConfig | undefined;
  /*** Registered media of the supplied media manifest; absent when the host supplied none. */
  readonly mediaAssets?: readonly MediaAsset[] | undefined;
}

/*** Rendered nodes, their Runtime bindings and the explicit availability of each control. */
export interface AnkhAuthoringInputFragment {
  readonly bindings: ComponentDataBindingRegistry;
  readonly inputs: readonly AnkhAuthoringInputConfiguration[];
  readonly nodes: readonly UiNode[];
}
