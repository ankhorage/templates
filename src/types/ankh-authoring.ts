import type { Capability } from '@ankhorage/contracts/capability';

export type AnkhAuthoringRouteId =
  | 'bindings'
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
  readonly screenMetadata?: Capability['id'];
  readonly screenRemove?: Capability['id'];
  readonly screenRequirements?: Capability['id'];
  readonly screenUpsert?: Capability['id'];
  readonly theme?: Capability['id'];
}

export interface AnkhAuthoringOwnerGap {
  readonly routeIds: readonly AnkhAuthoringRouteId[];
  readonly summary: string;
}
