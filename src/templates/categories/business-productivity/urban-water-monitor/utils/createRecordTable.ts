import type { UiNode } from '@ankhorage/contracts';

import { ANALYSIS_ENTITIES } from '../constants/analysisEntities.js';
import { EXCHANGE_ENTITIES } from '../constants/exchangeEntities.js';
import { OBSERVATION_ENTITIES } from '../constants/observationEntities.js';
import { SITE_ENTITIES } from '../constants/siteEntities.js';
import { SAMPLING_ENTITIES } from '../constants/samplingEntities.js';

/***
 * Create a table with one column per declared scalar field of a collection, so that a view never
 * drops a value state, qualifier, uncertainty, interval, license or other reported field.
 */
export default function createRecordTable(id: string, resource: string): UiNode {
  const entity = [
    ...OBSERVATION_ENTITIES,
    ...SITE_ENTITIES,
    ...SAMPLING_ENTITIES,
    ...ANALYSIS_ENTITIES,
    ...EXCHANGE_ENTITIES,
  ].find((candidate) => candidate.resource === resource);
  if (entity === undefined) throw new Error(`Unknown Urban Water Monitor resource ${resource}.`);

  return {
    id,
    type: 'DataTable',
    props: {
      rows: [],
      rowKey: 'id',
      density: 'compact',
      emptyTitle: 'No records',
      columns: entity.collection.fields
        .filter(({ type }) => type !== 'json')
        .map(({ name }) => ({
          id: name,
          header: name,
          cell: { kind: 'text', value: name },
          minWidth: 140,
        })),
    },
  };
}
