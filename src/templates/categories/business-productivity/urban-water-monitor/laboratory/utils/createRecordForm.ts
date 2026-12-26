import type {
  BindingCondition,
  BindingExpression,
  ComponentDataBinding,
  EventBinding,
} from '@ankhorage/contracts';

import { createTextNode } from '../../../../../../internal/createTextNode.js';
import { literal } from '../../utils/literal.js';
import { LAB_API, LAB_STATE } from '../constants/laboratory.js';
import type { LabField, LabForm, LabSection } from '../types/laboratory.js';
import createDisabledUnlessFilled from './createDisabledUnlessFilled.js';
import createFieldInput from './createFieldInput.js';
import createLabList from './createLabList.js';
import readLabState from './readLabState.js';
import writeLabState from './writeLabState.js';

/***
 * Create a form that submits one record. Blank inputs are left out of the request, numeric text
 * that is not a number is sent unchanged so the API rejects it, and success is reported only from
 * a confirmed operation result. Record ids, receipt times and audit actors are set by the server.
 */
export default function createRecordForm(form: LabForm): LabSection {
  const { fields } = form;
  const inputs = fields.map((field) => createFieldInput(form.id, field));
  const submitId = `${form.id}-save`;
  const statusId = `${form.id}-status`;

  return {
    node: {
      id: form.id,
      type: 'Card',
      props: { title: form.title, description: form.description },
      children: [
        ...inputs.map(({ node }) => node),
        { id: submitId, type: 'Button', props: { children: 'Save record' } },
        createTextNode(statusId, '', 'bodySmall'),
      ],
    },
    bindings: {
      ...Object.assign({}, ...inputs.map(({ bindings }) => bindings)),
      [submitId]: createSubmitBinding(submitId, form, fields),
      [statusId]: createStatusBinding(statusId, form.id),
    },
  };
}

/*** Resolve the request value of one field; a blank draft resolves to nothing and is omitted. */
function requestValue(formId: string, field: LabField): BindingExpression {
  const draft = readLabState(`${formId}.draft.${field.name}`);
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
    cases: [{ key: '', value: readLabState('unset') }],
    fallback: value,
  };
  return field.kind === 'provenance' ? { kind: 'object', fields: { source: present } } : present;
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
  const setStatus = (value: string, when?: BindingCondition): EventBinding =>
    writeLabState(`${form.id}.status`, literal(value), when);

  return {
    componentId,
    componentType: 'Button',
    props: {
      disabled: {
        value: createDisabledUnlessFilled(
          fields
            .filter(({ required }) => required === true)
            .map(({ name }) => `${form.id}.draft.${name}`),
        ),
      },
    },
    events: {
      press: [
        setStatus('saving'),
        { target: { capability, input: { body }, result } },
        setStatus('saved', confirmed),
        setStatus('failed', { source: { capability, result }, operator: 'notExists' }),
        ...form.reload.map((list) => ({ target: createLabList(list), when: confirmed })),
        writeLabState(`${form.id}.draft`, undefined, confirmed),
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
          source: readLabState(`${formId}.status`),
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
