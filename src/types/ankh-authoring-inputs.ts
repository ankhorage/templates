import type {
  ApiDefinitionRegistry,
  ComponentDataBindingRegistry,
  EventBinding,
  PropBinding,
  UiNode,
} from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';
import type { StructureMutation, StructureValue } from '@ankhorage/structure';

import type {
  AnkhAuthoringManifestMutationOperation,
  AnkhAuthoringMutationCapabilities,
  AnkhAuthoringMutationContext,
} from './ankh-authoring.js';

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
}

/*** The next value for the host to store at the request's `draftPath`, or why nothing changed. */
export type ApplyAnkhAuthoringDraftMutationResult =
  | { readonly reason: string; readonly status: 'rejected' }
  | { readonly status: 'updated'; readonly value: StructureValue };

/*** Availability of one control, identified by operation, property or event name and action index. */
export interface AnkhAuthoringInputConfiguration {
  readonly availability: 'available' | 'unavailable';
  readonly operation: AnkhAuthoringManifestMutationOperation;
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
}

/*** Rendered nodes, their Runtime bindings and the explicit availability of each control. */
export interface AnkhAuthoringInputFragment {
  readonly bindings: ComponentDataBindingRegistry;
  readonly inputs: readonly AnkhAuthoringInputConfiguration[];
  readonly nodes: readonly UiNode[];
}
