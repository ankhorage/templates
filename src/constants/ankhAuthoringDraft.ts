import { MEDIA_ASSET_KINDS } from '@ankhorage/contracts';
import type { StructureDescriptor } from '@ankhorage/structure';

/*** Request field naming the drafted value of each draft section. */
export const ANKH_AUTHORING_DRAFT_NAME_KEYS = {
  eventBindings: 'eventName',
  propBindings: 'propName',
  properties: 'property',
} as const;

/*** Shape of the host-owned `CreateBlankScreenInput` draft edited before a screen creation request. */
export const ANKH_AUTHORING_SCREEN_DRAFT_STRUCTURE = {
  kind: 'object',
  fields: {
    id: { value: { kind: 'scalar', type: 'string' } },
    name: { value: { kind: 'scalar', type: 'string' } },
    rootNodeId: { value: { kind: 'scalar', type: 'string' } },
  },
} as const satisfies StructureDescriptor;

/*** Shape of the host-owned draft edited before a URL media registration request. */
export const ANKH_AUTHORING_MEDIA_DRAFT_STRUCTURE = {
  kind: 'object',
  fields: {
    name: { value: { kind: 'scalar', type: 'string' } },
    kind: { value: { kind: 'enum', values: MEDIA_ASSET_KINDS } },
    url: { value: { kind: 'scalar', type: 'string' } },
  },
} as const satisfies StructureDescriptor;
