import type {
  BindingExpression,
  ComponentDataBinding,
  ComponentDataBindingRegistry,
  EventBinding,
  UiNode,
} from '@ankhorage/contracts';

import { createHeadingNode } from '../../../../../internal/createHeadingNode.js';
import { createTextNode } from '../../../../../internal/createTextNode.js';
import type { ScienceAction, ScienceField, ScienceSection } from '../types/scienceWorkflows.js';
import { literal } from '../utils/literal.js';
import { readScienceInput } from './readScienceInput.js';

/*** Render explicit scientific inputs and invoke only published Projects host capabilities. */
export default function createScienceForm(input: {
  readonly id: string;
  readonly title: string;
  readonly note: string;
  readonly fields: readonly ScienceField[];
  readonly actions: readonly ScienceAction[];
}): ScienceSection {
  const controls = input.fields.map(createField);
  const actions = input.actions.map(createAction);
  return {
    nodes: [
      createHeadingNode(`${input.id}-title`, input.title),
      createTextNode(`${input.id}-note`, input.note, 'bodySmall'),
      ...controls.map(({ node }) => node),
      ...actions.map(({ node }) => node),
    ],
    bindings: Object.assign(
      {},
      ...controls.map(({ binding }) => ({ [binding.componentId]: binding })),
      ...actions.map(({ bindings }) => bindings),
    ),
  };
}

/*** Keep the selected record or typed assumption in screen session state. */
function createField(field: ScienceField): {
  readonly node: UiNode;
  readonly binding: ComponentDataBinding;
} {
  const id = `uwm-science-${field.name.replaceAll('.', '-')}`;
  const select = field.source !== undefined;
  const event = select ? 'valueChange' : 'changeText';
  const owner = select ? 'select' : 'textInput';
  const options: BindingExpression =
    field.source === undefined
      ? literal([])
      : {
          kind: 'fallback',
          value: {
            kind: 'project',
            source: {
              capability: `api.urban-water-monitor.${field.source.resource}.list` as const,
              result: field.source.result,
              path: 'data',
            },
            fields: { value: 'id', label: field.source.labelField },
            fallbacks: { label: ['id'] },
          },
          fallback: literal([]),
        };
  return {
    node: {
      id,
      type: select ? 'Select' : 'TextInput',
      props: select
        ? { label: field.label, options: [], value: '' }
        : {
            placeholder: `${field.label}${field.required === false ? ' (optional)' : ''}`,
            value: '',
          },
    },
    binding: {
      componentId: id,
      componentType: select ? 'Select' : 'TextInput',
      props: {
        value: {
          value: {
            kind: 'fallback',
            value: readScienceInput.text(field.name),
            fallback: literal(''),
          },
        },
        ...(select ? { options: { value: options } } : {}),
      },
      events: {
        [event]: [
          {
            target: {
              capability: 'state.set',
              input: {
                path: literal(`urbanWater.science.${field.name}`),
                value: { capability: `${owner}.${event}` as const, path: 'payload.value' },
              },
            },
          },
        ],
      },
    },
  };
}

/*** Show a host operation's returned state and persistence receipt separately. */
function createAction(action: ScienceAction): {
  readonly node: UiNode;
  readonly bindings: ComponentDataBindingRegistry;
} {
  const capability = `api.urban-water-monitor.${action.operation}` as const;
  const statusId = `${action.id}-status`;
  const receiptId = `${action.id}-receipt`;
  const result: BindingExpression = { capability, result: action.result, path: 'data.status' };
  const outputs = action.outputs.map(({ label, path }, index) => ({
    id: `${action.id}-output-${index}`,
    label,
    value: { capability, result: action.result, path: `data.${path}` } as BindingExpression,
  }));
  const details = (action.details ?? []).map(({ label, path, field }, index) => ({
    id: `${action.id}-detail-${index}`,
    label,
    source: { capability, result: action.result, path: `data.${path}` } as BindingExpression,
    value: {
      capability: 'context.record',
      ...(field === undefined ? {} : { path: field }),
    } as BindingExpression,
  }));
  const events: readonly EventBinding[] = [
    { target: { capability, input: { body: action.body }, result: action.result } },
    ...(action.refresh === undefined
      ? []
      : [
          {
            target: action.refresh,
            when: {
              source: { capability, result: action.result, path: 'data.persisted' },
              operator: 'exists' as const,
            },
          },
        ]),
  ];
  const required = [
    ...action.required.map(readScienceInput.text),
    ...(action.requiredContext ?? []),
  ];
  const disabled = required.reduceRight<BindingExpression>(
    (rest, value) => ({
      kind: 'lookup',
      source: {
        kind: 'transform',
        value: { kind: 'fallback', value, fallback: literal('') },
        transforms: ['trim', 'length'],
      },
      cases: [{ key: 0, value: literal(true) }],
      fallback: rest,
    }),
    literal(false),
  );
  const outputBindings: ComponentDataBindingRegistry = Object.fromEntries(
    outputs.map(({ id, label, value }): [string, ComponentDataBinding] => [
      id,
      {
        componentId: id,
        componentType: 'Text',
        props: {
          text: {
            value: {
              kind: 'string',
              parts: [
                literal(`${label}: `),
                { kind: 'fallback', value, fallback: literal('not returned') },
              ],
            },
          },
        },
      },
    ]),
  );
  const detailBindings: ComponentDataBindingRegistry = Object.fromEntries(
    details.map(({ id, value }): [string, ComponentDataBinding] => [
      `${id}-item`,
      {
        componentId: `${id}-item`,
        componentType: 'Text',
        props: { text: { value } },
      },
    ]),
  );
  return {
    node: {
      id: `${action.id}-section`,
      type: 'View',
      children: [
        {
          id: action.id,
          type: 'Button',
          props: { children: action.label, variant: 'solid', disabled: true },
        },
        createTextNode(statusId, 'No calculation has been run.', 'bodySmall'),
        ...outputs.map(({ id }) => createTextNode(id, '', 'bodySmall')),
        ...details.flatMap(({ id, label, source }) => [
          createHeadingNode(`${id}-title`, label, 3),
          {
            id,
            type: 'View' as const,
            repeat: {
              source,
              itemAlias: 'record',
              empty: [
                createTextNode(`${id}-empty`, `No ${label.toLowerCase()} returned.`, 'bodySmall'),
              ],
            },
            children: [createTextNode(`${id}-item`, '', 'bodySmall')],
          },
        ]),
        createTextNode(receiptId, 'No estimate has been confirmed as stored.', 'bodySmall'),
      ],
    },
    bindings: {
      [action.id]: {
        componentId: action.id,
        componentType: 'Button',
        props: { disabled: { value: disabled } },
        events: { press: events },
      },
      [statusId]: {
        componentId: statusId,
        componentType: 'Text',
        props: {
          text: {
            value: {
              kind: 'fallback',
              value: result,
              fallback: literal('No calculation has been run or a saved result is reported below.'),
            },
            error: {
              state: 'error',
              value: literal('Calculation failed or referenced evidence is unavailable.'),
            },
          },
        },
      },
      ...outputBindings,
      ...detailBindings,
      [receiptId]: {
        componentId: receiptId,
        componentType: 'Text',
        props: {
          text: {
            value: {
              kind: 'string',
              parts: [
                literal('Stored estimate ID: '),
                {
                  kind: 'fallback',
                  value: { capability, result: action.result, path: 'data.persisted.data.id' },
                  fallback: literal('not confirmed'),
                },
              ],
            },
          },
        },
      },
    },
  };
}
