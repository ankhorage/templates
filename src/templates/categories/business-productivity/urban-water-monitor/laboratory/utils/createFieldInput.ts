import type { ComponentDataBinding, UiNode } from '@ankhorage/contracts';

import { literal } from '../../utils/literal.js';
import type { LabField, LabSection } from '../types/laboratory.js';
import createLabList from './createLabList.js';
import readLabState from './readLabState.js';
import writeLabState from './writeLabState.js';

/*** Create the input of one field, bound to its draft value and any loaded choices. */
export default function createFieldInput(formId: string, field: LabField): LabSection {
  const node = createInput(formId, field);
  return { node, bindings: { [node.id]: createInputBinding(formId, field) } };
}

/*** Identify the select, date picker or text input that captures one field. */
function inputType(field: LabField): 'DatePicker' | 'Select' | 'TextInput' {
  if (field.options !== undefined || field.source !== undefined) return 'Select';
  return field.kind === 'date' ? 'DatePicker' : 'TextInput';
}

/*** Create the input node of one field; optional fields say so. */
function createInput(formId: string, field: LabField): UiNode {
  const type = inputType(field);
  const label = field.required === true ? field.label : `${field.label} (optional)`;
  return {
    id: `${formId}-${field.name}`,
    type,
    props:
      type === 'TextInput'
        ? { placeholder: label, accessibilityLabel: label, value: '' }
        : { label, ...(field.options === undefined ? {} : { options: field.options }) },
  };
}

/*** Bind one input to its draft value and, for loaded choices, to the loaded records. */
function createInputBinding(formId: string, field: LabField): ComponentDataBinding {
  const type = inputType(field);
  const draft = `${formId}.draft.${field.name}`;
  const event = type === 'TextInput' ? 'changeText' : 'valueChange';
  const owner = type === 'TextInput' ? 'textInput' : type === 'Select' ? 'select' : 'datePicker';

  return {
    componentId: `${formId}-${field.name}`,
    componentType: type,
    props: {
      value: { value: { kind: 'fallback', value: readLabState(draft), fallback: literal('') } },
      ...(field.source === undefined
        ? {}
        : {
            options: {
              value: {
                kind: 'fallback',
                value: {
                  kind: 'project',
                  source: {
                    capability: createLabList(field.source).capability,
                    result: field.source.slot,
                    path: 'data',
                  },
                  fields: {
                    value: field.source.valueField ?? 'id',
                    label: field.source.labelField,
                  },
                  fallbacks: { label: [field.source.valueField ?? 'id'] },
                },
                fallback: literal([]),
              },
            },
          }),
    },
    events: {
      [event]: [writeLabState(draft, { capability: `${owner}.${event}`, path: 'payload.value' })],
    },
  };
}
