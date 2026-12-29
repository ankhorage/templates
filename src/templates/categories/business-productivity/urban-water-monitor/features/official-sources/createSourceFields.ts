import type { BindingExpression } from '@ankhorage/contracts';

import type { OfficialSourceOperation } from '../../types/officialSources.js';
import { createBinding } from '../../utils/createBinding.js';
import { createControl } from '../../utils/createControl.js';
import { createNode } from '../../utils/createNode.js';
import { createSetStateAction } from '../../utils/createSetStateAction.js';
import { literal } from '../../utils/literal.js';
import { readState } from '../../utils/readState.js';

/*** Compose only named host parameters; bounded page sizes use fixed choices. */
export function createSourceFields(id: string, operation: OfficialSourceOperation) {
  const controls = operation.fields.map((field) => createField(id, field));
  return {
    nodes: controls.flatMap((control) => control.nodes),
    dataBindings: Object.assign({}, ...controls.map((control) => control.dataBindings)),
    body: {
      kind: 'object',
      fields: {
        source: literal(operation.source),
        operation: literal(operation.operation),
        values: {
          kind: 'object',
          fields: {
            ...Object.fromEntries(
              Object.entries(operation.fixed ?? {}).map(([key, value]) => [key, literal(value)]),
            ),
            ...Object.fromEntries(operation.fields.map((field) => [field, valueOf(id, field)])),
          },
        },
      },
    } satisfies BindingExpression,
  };
}

/*** Expose fixed page limits and offsets while leaving provider identifiers explicitly entered. */
function choices(field: string): readonly string[] {
  if (['limit', 'rows', 'COUNT'].includes(field)) return ['10', '25', '50', '100'];
  if (['start', 'STARTINDEX'].includes(field))
    return ['0', '100', '200', '300', '400', '500', '600', '700', '800', '900', '1000'];
  return [];
}

/*** Convert declared numeric parameters through the existing Runtime binding transform. */
function valueOf(id: string, field: string): BindingExpression {
  const value = readState(`${id}.draft.${field}`, choices(field)[0] ?? '');
  return field === 'dataset_id' || choices(field).length > 0
    ? { kind: 'transform', value, transforms: ['number'] }
    : value;
}

/*** Create one controlled labelled parameter with a provider-specific input hint. */
function createField(id: string, field: string) {
  const key = `${id}-${field}`;
  const path = `${id}.draft.${field}`;
  const options = choices(field);
  const label = createNode('Text', `${key}-label`, { text: field, weight: 'semiBold' });
  if (options.length > 0) {
    const control = createControl({
      id: key,
      type: 'Select',
      path,
      initial: options[0] ?? '',
      props: {
        label: field,
        options: options.map((value) => ({ value, label: value })),
      },
    });
    return { nodes: [label, control.node], dataBindings: control.bindings };
  }
  return {
    nodes: [
      label,
      createNode('TextInput', key, {
        value: '',
        placeholder: ['from', 'to'].includes(field)
          ? 'YYYY-MM-DDTHH:mm:ssZ'
          : field === 'cursor'
            ? 'Empty for first page; otherwise returned nextCursor'
            : field,
      }),
    ],
    dataBindings: createBinding(key, 'TextInput', {
      props: { value: readState(path, '') },
      events: {
        changeText: [
          createSetStateAction(path, { capability: 'textInput.changeText', path: 'payload.value' }),
        ],
      },
    }),
  };
}
