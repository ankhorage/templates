import type {
  BindingCondition,
  BindingExpression,
  BindingValue,
  ComponentDataBinding,
  EventBinding,
  UiNode,
} from '@ankhorage/contracts';

import { createTextNode } from '../../../../../../internal/createTextNode.js';
import { LAB_API, LAB_STATE } from '../constants/laboratory.js';
import type { LabField, LabForm, LabSection } from '../types/laboratory.js';
import createLabList from './createLabList.js';

/***
 * Create a form that submits one record. Blank inputs are left out of the request, numeric text
 * that is not a number is sent unchanged so the API rejects it, and success is reported only from
 * a confirmed operation result. The record id is an input because no published binding creates one.
 */
export default function createRecordForm(form: LabForm): LabSection {
  const fields: readonly LabField[] = [
    { name: 'id', label: 'Record ID (new UUID)', required: true },
    ...form.fields,
  ];
  const submitId = `${form.id}-save`;
  const statusId = `${form.id}-status`;

  return {
    node: {
      id: form.id,
      type: 'Card',
      props: { title: form.title, description: form.description },
      children: [
        ...fields.map((field) => createInput(form.id, field)),
        { id: submitId, type: 'Button', props: { children: 'Save record' } },
        createTextNode(statusId, '', 'bodySmall'),
      ],
    },
    bindings: {
      ...Object.fromEntries(
        fields.map((field) => {
          const binding = createInputBinding(form.id, field);
          return [binding.componentId, binding];
        }),
      ),
      [submitId]: createSubmitBinding(submitId, form, fields),
      [statusId]: createStatusBinding(statusId, form.id),
    },
  };
}

/*** Create a literal expression. */
function literal(value: BindingValue): BindingExpression {
  return { kind: 'literal', value };
}

/*** Read one session value of the laboratory namespace. */
function state(path: string): BindingExpression {
  return { capability: `state.${LAB_STATE}`, path };
}

/*** Identify the input node of one field. */
function inputId(formId: string, field: LabField): string {
  return `${formId}-${field.name}`;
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
    id: inputId(formId, field),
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
    componentId: inputId(formId, field),
    componentType: type,
    props: {
      value: { value: { kind: 'fallback', value: state(draft), fallback: literal('') } },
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
                  fields: { value: 'id', label: field.source.labelField },
                  fallbacks: { label: ['id'] },
                },
                fallback: literal([]),
              },
            },
          }),
    },
    events: {
      [event]: [
        {
          target: {
            capability: 'state.set',
            input: {
              path: literal(`${LAB_STATE}.${draft}`),
              value: { capability: `${owner}.${event}`, path: 'payload.value' },
            },
          },
        },
      ],
    },
  };
}

/*** Resolve the request value of one field; a blank draft resolves to nothing and is omitted. */
function requestValue(formId: string, field: LabField): BindingExpression {
  const draft = state(`${formId}.draft.${field.name}`);
  const value: BindingExpression =
    field.kind === 'number'
      ? {
          kind: 'fallback',
          value: { kind: 'transform', value: draft, transforms: ['number'] },
          fallback: draft,
        }
      : draft;
  const present: BindingExpression = {
    kind: 'lookup',
    source: draft,
    cases: [{ key: '', value: state('unset') }],
    fallback: value,
  };
  return field.kind === 'provenance' ? { kind: 'object', fields: { source: present } } : present;
}

/*** Disable submission until every required field holds a non-blank value. */
function disabledUnlessFilled(formId: string, fields: readonly LabField[]): BindingExpression {
  return fields
    .filter(({ required }) => required === true)
    .reduceRight<BindingExpression>(
      (rest, { name }) => ({
        kind: 'lookup',
        source: {
          kind: 'transform',
          value: {
            kind: 'fallback',
            value: state(`${formId}.draft.${name}`),
            fallback: literal(''),
          },
          transforms: ['trim', 'length'],
        },
        cases: [{ key: 0, value: literal(true) }],
        fallback: rest,
      }),
      literal(false),
    );
}

/*** Submit the record, report the confirmed outcome and reload the affected lists. */
function createSubmitBinding(
  componentId: string,
  form: LabForm,
  fields: readonly LabField[],
): ComponentDataBinding {
  const capability = `${LAB_API}.${form.resource}.create` as const;
  const result = `${LAB_STATE}.${form.id}.write`;
  const confirmed: BindingCondition = { source: { capability, result }, operator: 'exists' };
  const body: BindingExpression = {
    kind: 'object',
    fields: {
      ...Object.fromEntries(
        fields.map((field) => [
          field.kind === 'provenance' ? 'provenance' : field.name,
          requestValue(form.id, field),
        ]),
      ),
      ...Object.fromEntries(
        Object.entries(form.constants ?? {}).map(([name, value]) => [name, literal(value)]),
      ),
    },
  };
  /*** Write one submit state of this form. */
  const setStatus = (value: string, when?: BindingCondition): EventBinding => ({
    target: {
      capability: 'state.set',
      input: { path: literal(`${LAB_STATE}.${form.id}.status`), value: literal(value) },
    },
    ...(when === undefined ? {} : { when }),
  });

  return {
    componentId,
    componentType: 'Button',
    props: { disabled: { value: disabledUnlessFilled(form.id, fields) } },
    events: {
      press: [
        setStatus('saving'),
        { target: { capability, input: { body }, result } },
        setStatus('saved', confirmed),
        setStatus('failed', { source: { capability, result }, operator: 'notExists' }),
        ...form.reload.map((list) => ({ target: createLabList(list), when: confirmed })),
        {
          target: {
            capability: 'state.delete',
            input: { path: literal(`${LAB_STATE}.${form.id}.draft`) },
          },
          when: confirmed,
        },
      ],
    },
  };
}

/*** Show the submit state of one form. */
function createStatusBinding(componentId: string, formId: string): ComponentDataBinding {
  return {
    componentId,
    componentType: 'Text',
    props: {
      text: {
        value: {
          kind: 'lookup',
          source: state(`${formId}.status`),
          cases: [
            { key: 'saving', value: literal('Saving…') },
            { key: 'saved', value: literal('Saved.') },
            { key: 'failed', value: literal('Not saved. Check the values and your access.') },
          ],
          fallback: literal(''),
        },
      },
    },
  };
}
