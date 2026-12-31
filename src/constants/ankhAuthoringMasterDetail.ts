import { STRUCTURE_DESCRIPTOR } from '@ankhorage/contracts';
import type { StructureDescriptor } from '@ankhorage/structure';

/***
 * The optional `masterDetail` member of a Stack navigator node, holding the relationship exactly as
 * Contracts describes it.
 */
export const ANKH_AUTHORING_MASTER_DETAIL_STRUCTURE = {
  fields: {
    masterDetail: {
      optional: true,
      value: { id: STRUCTURE_DESCRIPTOR.roots['navigator-master-detail'], kind: 'ref' },
    },
  },
  kind: 'object',
} as const satisfies StructureDescriptor;
