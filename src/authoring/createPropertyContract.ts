import { isMediaAssetReference, type MediaAsset } from '@ankhorage/contracts';
import type { UiComponentPropSchema } from '@ankhorage/contracts/ui';
import { type StructureDescriptor, validateValue } from '@ankhorage/structure';
import { isDeepEqual, isRecord, readOwnProperty } from '@ankhorage/utility/object';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

import { createColorContract } from './createColorContract.js';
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
 * manifest update: scalar literals, colors held to their `colorDomain`, keyed item lists that
 * declare a color, and references to one of the `mediaAssets` of a published media kind. Returns
 * `undefined` for every other value shape.
 */
export function createPropertyContract(
  schema: UiComponentPropSchema,
  swatchIds: readonly string[],
  mediaAssets: readonly MediaAsset[] = [],
): PropertyContract | undefined {
  if (schema.type === 'media') return mediaContract(schema.mediaKinds, mediaAssets);
  if (schema.type === 'color') return colorContract(schema, '', swatchIds);
  if (schema.type === 'array') return itemListContract(schema.itemSchema, swatchIds);
  const structure = scalarStructure(schema);
  return structure
    ? { structure, presentation: {}, accepts: (value) => isStructureValue(structure, value) }
    : undefined;
}

/***
 * Accept a reference to a registered asset of a published kind. `null` removes the reference the node
 * holds; any other current value, such as a URL source, cannot be removed this way.
 */
function mediaContract(
  mediaKinds: UiComponentPropSchema['mediaKinds'],
  mediaAssets: readonly MediaAsset[],
): PropertyContract {
  return {
    structure: {
      kind: 'object',
      fields: { mediaId: { value: { kind: 'scalar', type: 'string' } } },
    },
    presentation: {},
    accepts: (value, current) => {
      if (value === null) return isMediaAssetReference(current);
      return (
        isMediaAssetReference(value) &&
        mediaAssets.some(
          (asset) =>
            asset.id === value.mediaId && (!mediaKinds?.length || mediaKinds.includes(asset.kind)),
        )
      );
    },
  };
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

/*** Edit a color through the forms and controls its published domain allows. */
function colorContract(
  schema: Pick<UiComponentPropSchema, 'colorDomain'>,
  path: string,
  swatchIds: readonly string[],
): PropertyContract | undefined {
  const { colorDomain } = schema;
  const color = colorDomain && createColorContract(colorDomain, swatchIds);
  if (!color) return undefined;
  return {
    structure: color.structure,
    presentation: color.present(path),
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
  // A media item field stays opaque: list drafts offer no media assignment.
  const authored =
    schema.type === 'color'
      ? colorContract(schema, `*/${key}`, swatchIds)
      : schema.type === 'media'
        ? undefined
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
