import type { DbFieldDefinition, DbFieldGeneration, DbFieldType } from '@ankhorage/contracts/db';

import type { UwmEntity } from '../types/database.js';

/** Declaration of one entity; every entity additionally receives a server-generated `id`. */
interface UwmEntityInput extends Partial<Omit<UwmEntity, 'collection' | 'resource'>> {
  readonly resource: string;
  readonly table: string;
  readonly required: Readonly<Record<string, DbFieldType>>;
  readonly optional?: Readonly<Record<string, DbFieldType>>;
  readonly unique?: readonly string[];
  readonly defaults?: Readonly<Record<string, string>>;
  /** Fields the server fills on insert; a client cannot supply them. */
  readonly generated?: Readonly<Record<string, DbFieldGeneration>>;
}

/*** Declare one Urban Water Monitor entity and its `uwm_` collection. */
export default function createUwmEntity(input: UwmEntityInput): UwmEntity {
  const {
    resource,
    table,
    required,
    optional = {},
    unique = [],
    defaults = {},
    generated = {},
    ...rest
  } = input;
  const defaultValues = new Map(Object.entries(defaults));
  const generations = new Map(Object.entries(generated));

  /*** Declare the fields of one requiredness group. */
  const toFields = (
    group: Readonly<Record<string, DbFieldType>>,
    isRequired: boolean,
  ): readonly DbFieldDefinition[] =>
    Object.entries(group).map(([name, type]) => {
      const defaultValue = defaultValues.get(name);
      const generatedOnInsert = generations.get(name);
      return {
        name,
        type,
        ...(isRequired ? { required: true } : {}),
        ...generationOf(name, type),
        ...(unique.includes(name) ? { unique: true } : {}),
        ...(defaultValue === undefined ? {} : { defaultValue }),
        ...(generatedOnInsert === undefined ? {} : { generatedOnInsert }),
      };
    });

  return {
    resource,
    collection: {
      name: `uwm_${table}`,
      primaryKey: 'id',
      fields: [...toFields({ id: 'uuid', ...required }, true), ...toFields(optional, false)],
    },
    choices: {},
    references: {},
    updatable: [],
    variants: [],
    published: false,
    removable: false,
    ...rest,
  };
}

/*** Leave record ids and receipt times to the service, which rejects values supplied by a client. */
function generationOf(
  name: string,
  type: DbFieldType,
): { readonly generatedOnInsert?: DbFieldGeneration } {
  if (name === 'id' && type === 'uuid') return { generatedOnInsert: 'uuid' };
  return name === 'ingested_at' && type === 'datetime'
    ? { generatedOnInsert: 'utc-receipt-time' }
    : {};
}
