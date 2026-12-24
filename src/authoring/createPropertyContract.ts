import type { UiComponentPropSchema } from '@ankhorage/contracts/ui';
import { type StructureDescriptor, validateValue } from '@ankhorage/structure';
import { isDeepEqual, isRecord, readOwnProperty } from '@ankhorage/utility/object';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

import { createColorContract } from './createColorContract.js';
import { createSwatchPresentation } from './createSwatchPresentation.js';
import { resolveContractReference } from './resolveContractReference.js';
import { toStructureValue } from './toStructureValue.js';

export interface PropertyContract {
  readonly presentation: NonNullable<StructureProjectionInput['presentation']>;
  readonly structure: StructureDescriptor;
  /*** Whether a literal may replace `current`, the value the node holds now. */
  readonly accepts: (value: unknown, current: unknown) => boolean;
}

type ItemField = NonNullable<UiComponentPropSchema['itemSchema']>[number];

/***
 * Derive the one contract that projects an instance property, validates its drafts and authorizes the
 * manifest update: scalar literals, colors held to their `colorDomain`, and keyed item lists that
 * declare a color. Returns `undefined` for every other value shape.
 */
export function createPropertyContract(
  schema: UiComponentPropSchema,
  swatchIds: readonly string[],
): PropertyContract | undefined {
  if (schema.type === 'color') return colorContract(schema, '', swatchIds);
  if (schema.type === 'array') return itemListContract(schema.itemSchema, swatchIds);
  const structure = scalarStructure(schema);
  return structure
    ? { structure, presentation: {}, accepts: (value) => isStructureValue(structure, value) }
    : undefined;
}

/*** Describe the boolean, number, string and enum literals published metadata declares. */
function scalarStructure(schema: UiComponentPropSchema): StructureDescriptor | undefined {
  if (schema.type === 'boolean' || schema.type === 'number') {
    return { kind: 'scalar', type: schema.type };
  }
  if (schema.type === 'enum') {
    return schema.enum ? { kind: 'enum', values: schema.enum } : undefined;
  }
  if (schema.type !== 'string') return undefined;
  const values = schema.enum?.filter((value) => typeof value === 'string');
  return values ? { kind: 'enum', values } : { kind: 'scalar', type: 'string' };
}

/*** Edit a hex-only color with the picker and offer swatch names on reference fields. */
function colorContract(
  schema: Pick<UiComponentPropSchema, 'colorDomain'>,
  path: string,
  swatchIds: readonly string[],
): PropertyContract | undefined {
  const { colorDomain } = schema;
  const color = colorDomain && createColorContract(colorDomain, swatchIds);
  if (!color) return undefined;
  const picker =
    colorDomain.scalar === 'opaqueHex' && colorDomain.roles === undefined
      ? { [path]: { editor: 'color' as const } }
      : {};
  return {
    structure: color.structure,
    presentation: {
      ...picker,
      ...(colorDomain.swatchReference === true ? createSwatchPresentation(path, swatchIds) : {}),
    },
    accepts: (value) => color.accepts(value),
  };
}

/*** Describe an item list that declares at least one color; its other fields keep their own values. */
function itemListContract(
  itemSchema: UiComponentPropSchema['itemSchema'],
  swatchIds: readonly string[],
): PropertyContract | undefined {
  if (!itemSchema?.some((field) => field.schema.type === 'color')) return undefined;
  const fields = itemSchema.map((field) => itemFieldContract(field, swatchIds));
  return {
    structure: {
      kind: 'ordered-list',
      item: {
        kind: 'object',
        fields: Object.fromEntries(
          fields.map(({ contract, key, required }) => [
            key,
            { value: contract.structure, ...(required ? {} : { optional: true }) },
          ]),
        ),
      },
    },
    presentation: Object.assign(
      {},
      ...fields.map(({ contract }) => contract.presentation),
    ) as PropertyContract['presentation'],
    accepts: (value, current) => {
      const items: readonly unknown[] = Array.isArray(current) ? current : [];
      return (
        Array.isArray(value) &&
        value.every(
          (item) =>
            isRecord(item) &&
            Object.keys(item).every((key) => fields.some((field) => field.key === key)) &&
            fields.every(({ contract, key, required }) =>
              Object.hasOwn(item, key)
                ? contract.accepts(
                    readOwnProperty(item, key),
                    items.map((entry) => (isRecord(entry) ? readOwnProperty(entry, key) : entry)),
                  )
                : !required,
            ),
        )
      );
    },
  };
}

/***
 * Describe one item field. A field this editor cannot author, such as a media marker, is opaque and
 * accepts only a value the list already holds under the same key.
 */
function itemFieldContract(
  { key, required, schema }: ItemField,
  swatchIds: readonly string[],
): { readonly contract: PropertyContract; readonly key: string; readonly required: boolean } {
  const authored =
    schema.type === 'color'
      ? colorContract(schema, `*/${key}`, swatchIds)
      : createPropertyContract(schema, swatchIds);
  return {
    key,
    required: required === true,
    contract: authored ?? {
      structure: { kind: 'opaque' },
      presentation: {},
      accepts: (value, existing) =>
        Array.isArray(existing) && existing.some((candidate) => isDeepEqual(candidate, value)),
    },
  };
}

/*** Validate a literal against a structure, treating a non-serializable value as invalid. */
function isStructureValue(structure: StructureDescriptor, value: unknown): boolean {
  if (typeof value === 'number' && !Number.isFinite(value)) return false;
  if (value === undefined) return false;
  return validateValue(structure, toStructureValue(value), {
    resolveReference: resolveContractReference,
  }).ok;
}
