import type {
  BindingExpression,
  BindingInvocation,
  ComponentDataBindingRegistry,
  EventBinding,
} from '@ankhorage/contracts';

import { createPrimaryActionNode } from '../../../../../../../internal/createPrimaryActionNode.js';
import { createTextNode } from '../../../../../../../internal/createTextNode.js';
import { API_PREFIX, STATE_NAMESPACE } from '../constants/sampling.js';
import type { RecordList, ScienceSection } from '../types/sampling.js';
import literal from './literal.js';

interface SubmitInput {
  readonly formId: string;
  readonly label: string;
  /** Declared operation such as `sample.create`. */
  readonly operation: string;
  readonly body: Readonly<Record<string, BindingExpression>>;
  /** Identifier of the record an update changes. */
  readonly recordId?: BindingExpression;
  readonly refresh?: readonly RecordList[];
}

/***
 * Create the submit button of a form with its truthful status line. Lists are read again and the
 * entries are cleared only after the service accepted the record.
 */
export default function createSubmitSection(input: SubmitInput): ScienceSection {
  const id = `uwm-${input.formId}-submit`;
  const statusId = `${id}-status`;
  const bindings: ComponentDataBindingRegistry = {
    [id]: {
      componentId: id,
      componentType: 'Button',
      props: {
        disabled: {
          value: {
            kind: 'fallback',
            value: { capability: 'runtime.eventOperation', path: 'loading' },
            fallback: literal(false),
          },
        },
      },
      events: { press: createSubmitEvents(input) },
    },
    [statusId]: {
      componentId: statusId,
      componentType: 'Text',
      props: { text: { value: createStatusText(id) } },
    },
  };
  return {
    nodes: [createPrimaryActionNode(id, input.label), createTextNode(statusId, '', 'bodySmall')],
    bindings,
  };
}

/*** Write the record, then refresh and clear only when the write produced a result. */
function createSubmitEvents(input: SubmitInput): readonly EventBinding[] {
  const capability = `${API_PREFIX}.${input.operation}` as const;
  const result = `${STATE_NAMESPACE}.result.${input.formId}`;
  const write: BindingInvocation = {
    capability,
    result,
    input: {
      body: { kind: 'object', fields: input.body },
      ...(input.recordId === undefined ? {} : { id: input.recordId }),
    },
  };
  const accepted = { operator: 'exists', source: { capability, result } } as const;
  const clear: BindingInvocation = {
    capability: 'state.delete',
    input: { path: literal(`${STATE_NAMESPACE}.forms.${input.formId}`) },
  };
  const followUps = [...(input.refresh ?? []).map(({ loader }) => loader), clear];
  return [{ target: write }, ...followUps.map((target) => ({ target, when: accepted }))];
}

/*** Report the state of this button's operation only; idle and foreign operations stay silent. */
function createStatusText(nodeId: string): BindingExpression {
  return {
    kind: 'lookup',
    source: { capability: 'runtime.eventOperation', path: 'nodeId' },
    cases: [
      {
        key: nodeId,
        value: {
          kind: 'lookup',
          source: { capability: 'runtime.eventOperation', path: 'status' },
          cases: [
            { key: 'loading', value: literal('Saving…') },
            { key: 'success', value: literal('Saved by the service.') },
            {
              key: 'error',
              value: literal('Not saved. The service did not accept this submission.'),
            },
          ],
          fallback: literal(''),
        },
      },
    ],
    fallback: literal(''),
  };
}
