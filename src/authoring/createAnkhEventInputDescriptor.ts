import type { BindingCapabilityOption } from '@ankhorage/runtime/bindings';
import type { StructureDescriptor, StructureObjectField } from '@ankhorage/structure';
import { isRecord, readOwnProperty } from '@ankhorage/utility/object';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

type InputField = BindingCapabilityOption['inputFields'][number];
type Presentation = NonNullable<StructureProjectionInput['presentation']>;

/***
 * Narrow one event draft's input map to the fields Runtime declares for its selected capability.
 * String, number and boolean fields take a typed literal. A current value that is anything else,
 * including an undeclared key, keeps the published expression descriptor so it is never dropped. An
 * absent field of another type is opaque: it is named as having no editor and cannot be written.
 * The accepted structure omits it, so no replacement of an ancestor can introduce it either.
 */
export function createAnkhEventInputDescriptor(
  fields: readonly InputField[],
  current: unknown,
  expression: StructureDescriptor,
): {
  readonly accepted: StructureDescriptor;
  readonly presentation: Presentation;
  readonly structure: StructureDescriptor;
} {
  const values = isRecord(current) ? current : {};
  const declared = fields.map((field) => {
    const value = readOwnProperty<unknown>(values, field.name);
    return [field.name, inputField(field, value, expression)] as const;
  });
  const undeclared = Object.keys(values)
    .filter((name) => !fields.some((field) => field.name === name))
    .map((name) => [name, { optional: true, value: expression }] as const);
  const entries = [...declared, ...undeclared];
  return {
    accepted: {
      kind: 'object',
      fields: Object.fromEntries(entries.filter(([, field]) => field.value.kind !== 'opaque')),
    },
    presentation: Object.fromEntries(
      fields.flatMap((field) =>
        fieldPresentation(field, readOwnProperty<unknown>(values, field.name)),
      ),
    ),
    structure: { kind: 'object', fields: Object.fromEntries(entries) },
  };
}

/*** Choose the typed literal, preserved expression or unavailable descriptor of one field. */
function inputField(
  field: InputField,
  value: unknown,
  expression: StructureDescriptor,
): StructureObjectField {
  const type = scalarType(field);
  if (type !== undefined && (value === undefined || isLiteralOf(value, type))) {
    return {
      optional: true,
      value: {
        kind: 'object',
        fields: {
          kind: { value: { kind: 'enum', values: ['literal'] } },
          value: { value: { kind: 'scalar', type } },
        },
      },
    };
  }
  return { optional: true, value: value === undefined ? { kind: 'opaque' } : expression };
}

/*** Label one field with its required marker and say why it has no typed editor. */
function fieldPresentation(
  field: InputField,
  value: unknown,
): readonly (readonly [string, Presentation[string]])[] {
  const path = `target/input/${encodeURIComponent(field.name)}`;
  const label = field.required ? `${field.label} (required)` : field.label;
  const type = scalarType(field);
  if (type !== undefined && (value === undefined || isLiteralOf(value, type))) {
    return [
      [path, { label }],
      [`${path}/kind`, { readOnly: true }],
    ];
  }
  const reason = `No typed editor is available for ${field.value.type} values.`;
  if (value === undefined) return [[path, { inherited: reason, label }]];
  const description =
    type === undefined ? reason : `The existing expression is not a ${type} literal and is kept.`;
  return [[path, { description, label }]];
}

/*** Recognize the field types that have a typed literal editor. */
function scalarType(field: InputField): 'boolean' | 'number' | 'string' | undefined {
  const { type } = field.value;
  return type === 'boolean' || type === 'number' || type === 'string' ? type : undefined;
}

/*** Recognize a literal expression that a typed editor can show without changing it. */
function isLiteralOf(value: unknown, type: 'boolean' | 'number' | 'string'): boolean {
  return (
    isRecord(value) &&
    Object.keys(value).length === 2 &&
    readOwnProperty(value, 'kind') === 'literal' &&
    typeof readOwnProperty(value, 'value') === type
  );
}
