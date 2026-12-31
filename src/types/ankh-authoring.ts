import type { AppManifest, BindingExpression, BindingInputMap } from '@ankhorage/contracts';
import type { UiNode } from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';
import type { StructurePresentationVariant } from '@ankhorage/zora/structure-projection';

/*** ZORA value-path variants for each Structure-projected authoring surface. */
export interface AnkhAuthoringStructurePresentationVariants {
  readonly componentDataBindingRegistry?: Readonly<Record<string, StructurePresentationVariant>>;
  readonly masterDetail?: Readonly<Record<string, StructurePresentationVariant>>;
  readonly metadata?: Readonly<Record<string, StructurePresentationVariant>>;
  readonly requirements?: Readonly<Record<string, StructurePresentationVariant>>;
  readonly theme?: Readonly<Record<string, StructurePresentationVariant>>;
  readonly themeColorConfig?: Readonly<Record<string, StructurePresentationVariant>>;
  /*** Shared by the light and dark ThemeModeConfig projections. */
  readonly themeColors?: Readonly<Record<string, StructurePresentationVariant>>;
  readonly themeRadii?: Readonly<Record<string, StructurePresentationVariant>>;
  readonly themeShadows?: Readonly<Record<string, StructurePresentationVariant>>;
  readonly themeSpacing?: Readonly<Record<string, StructurePresentationVariant>>;
  readonly themeTypography?: Readonly<Record<string, StructurePresentationVariant>>;
  readonly uiNode?: Readonly<Record<string, StructurePresentationVariant>>;
}

export type AnkhAuthoringRouteId =
  | 'bindings'
  | 'master-detail'
  | 'media'
  | 'properties'
  | 'screen-detail'
  | 'screens'
  | 'theme'
  | 'theme-colors'
  | 'theme-component'
  | 'theme-pattern'
  | 'theme-radii'
  | 'theme-shadows'
  | 'theme-spacing'
  | 'theme-typography';

export type AnkhAuthoringRouteAvailability = 'manifest-ready' | 'unavailable';

export interface AnkhAuthoringRoute {
  readonly availability: AnkhAuthoringRouteAvailability;
  readonly id: AnkhAuthoringRouteId;
  readonly pathname: string;
  readonly reason?: string;
}

export interface AnkhAuthoringMutationCapabilities {
  readonly bindingEventAppend?: Capability['id'];
  readonly bindingEventMove?: Capability['id'];
  readonly bindingEventRemove?: Capability['id'];
  readonly bindingPropRemove?: Capability['id'];
  readonly bindingPropUpsert?: Capability['id'];
  readonly instancePropertyUpdate?: Capability['id'];
  readonly masterDetail?: Capability['id'];
  /*** Host operation that picks a device file, stores it and registers it as a new media asset. */
  readonly mediaImport?: Capability['id'];
  readonly mediaRemove?: Capability['id'];
  /*** Host operation that picks a device file and replaces the bytes of one stored media asset. */
  readonly mediaReplace?: Capability['id'];
  readonly mediaUrlRegister?: Capability['id'];
  readonly screenCreate?: Capability['id'];
  readonly screenMetadata?: Capability['id'];
  readonly screenRemove?: Capability['id'];
  readonly screenRequirements?: Capability['id'];
  readonly screenUpsert?: Capability['id'];
  readonly theme?: Capability['id'];
}

export type AnkhAuthoringManifestMutationOperation =
  | 'bindingEventAppend'
  | 'bindingEventMove'
  | 'bindingEventRemove'
  | 'bindingPropRemove'
  | 'bindingPropUpsert'
  | 'instancePropertyUpdate'
  | 'screenRemove'
  | 'screenUpsert';

interface AnkhAuthoringMutationAction {
  readonly id: string;
  readonly label: string;
}

/*** Host-owned request context included with every operation; Templates does not interpret or authorize it. */
export interface AnkhAuthoringMutationContext {
  readonly input: BindingInputMap;
}

/***
 * Host capability that opens one screen of the browser. The request carries the card's canonical
 * `screenId` beside the optional host context, and needs no mutation authority.
 */
export interface AnkhAuthoringScreenSelection {
  readonly capability: Capability['id'];
  readonly context?: AnkhAuthoringMutationContext;
}

/***
 * The Stack whose master-detail relationship is authored. `navigatorPath` names the routes leading
 * from the root navigator to that Stack; an empty path is the root navigator itself.
 */
export interface AnkhAuthoringMasterDetailContext {
  readonly manifest: AppManifest;
  readonly navigatorPath: readonly string[];
}

/***
 * Screen browser layout from the `md` breakpoint: a horizontal rail, a vertical list suited to a
 * narrow editor side panel, or a ZORA card pile.
 */
export type AnkhAuthoringScreenBrowserPresentation = 'card-pile' | 'content-rail' | 'vertical-list';

/*** Exact published inputs for one screen upsert request. */
export interface AnkhAuthoringScreenUpsertAction extends AnkhAuthoringMutationAction {
  readonly input: Readonly<{ readonly screen: BindingExpression }>;
}

/*** Exact published inputs for one screen removal request. */
export interface AnkhAuthoringScreenRemoveAction extends AnkhAuthoringMutationAction {
  readonly input: Readonly<{ readonly screenId: BindingExpression }>;
}

/*** Exact published inputs for one literal instance-property update request. */
export interface AnkhAuthoringInstancePropertyUpdateAction extends AnkhAuthoringMutationAction {
  readonly input: Readonly<{
    readonly nodeId: BindingExpression;
    readonly property: BindingExpression;
    readonly value: BindingExpression;
    readonly screenId?: BindingExpression;
  }>;
}

/*** Exact published inputs for one binding-property upsert request. */
export interface AnkhAuthoringBindingPropUpsertAction extends AnkhAuthoringMutationAction {
  readonly input: Readonly<{
    readonly binding: BindingExpression;
    readonly nodeId: BindingExpression;
    readonly propName: BindingExpression;
    readonly screenId?: BindingExpression;
  }>;
}

/*** Exact published inputs for one binding-property removal request. */
export interface AnkhAuthoringBindingPropRemoveAction extends AnkhAuthoringMutationAction {
  readonly input: Readonly<{
    readonly nodeId: BindingExpression;
    readonly propName: BindingExpression;
    readonly screenId?: BindingExpression;
  }>;
}

/*** Exact published inputs for one binding-event append request. */
export interface AnkhAuthoringBindingEventAppendAction extends AnkhAuthoringMutationAction {
  readonly input: Readonly<{
    readonly binding: BindingExpression;
    readonly eventName: BindingExpression;
    readonly nodeId: BindingExpression;
    readonly screenId?: BindingExpression;
  }>;
}

/*** Exact published inputs for one binding-event removal request. */
export interface AnkhAuthoringBindingEventRemoveAction extends AnkhAuthoringMutationAction {
  readonly input: Readonly<{
    readonly eventName: BindingExpression;
    readonly index: BindingExpression;
    readonly nodeId: BindingExpression;
    readonly screenId?: BindingExpression;
  }>;
}

/*** Exact published inputs for one binding-event move request. */
export interface AnkhAuthoringBindingEventMoveAction extends AnkhAuthoringMutationAction {
  readonly input: Readonly<{
    readonly destinationIndex: BindingExpression;
    readonly eventName: BindingExpression;
    readonly nodeId: BindingExpression;
    readonly sourceIndex: BindingExpression;
    readonly screenId?: BindingExpression;
  }>;
}

/*** Host-selected operation requests; each remains independent rather than becoming a generic mutation payload. */
export interface AnkhAuthoringMutationActions {
  readonly bindingEventAppend?: AnkhAuthoringBindingEventAppendAction;
  readonly bindingEventMove?: AnkhAuthoringBindingEventMoveAction;
  readonly bindingEventRemove?: AnkhAuthoringBindingEventRemoveAction;
  readonly bindingPropRemove?: AnkhAuthoringBindingPropRemoveAction;
  readonly bindingPropUpsert?: AnkhAuthoringBindingPropUpsertAction;
  readonly instancePropertyUpdate?: AnkhAuthoringInstancePropertyUpdateAction;
  readonly screenRemove?: AnkhAuthoringScreenRemoveAction;
  readonly screenUpsert?: AnkhAuthoringScreenUpsertAction;
}

export interface AnkhAuthoringOperationActionConfiguration {
  readonly availability: 'available' | 'unavailable';
  readonly operation: AnkhAuthoringManifestMutationOperation;
  readonly reason?: string;
}

export interface AnkhAuthoringOwnerGap {
  readonly routeIds: readonly AnkhAuthoringRouteId[];
  readonly summary: string;
}

/*** Screens that can be truthfully composed from independently supplied authoring owner values. */
export type AnkhAuthoringScreens = Readonly<
  Partial<
    Record<
      | 'bindings'
      | 'master-detail'
      | 'media'
      | 'properties'
      | 'screen-detail'
      | 'screens'
      | 'theme-component'
      | 'theme-radii'
      | 'theme-shadows'
      | 'theme-spacing'
      | 'theme-typography',
      UiNode
    >
  > &
    Record<'theme' | 'theme-colors', UiNode>
>;
