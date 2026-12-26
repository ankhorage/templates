import { createTextNode } from '../../../../../../internal/createTextNode.js';
import { literal } from '../../utils/literal.js';
import { HOST_OPERATIONS } from '../constants/hostOperations.js';
import { LAB_API, LAB_STATE } from '../constants/laboratory.js';
import type { LabList, LabSection } from '../types/laboratory.js';
import createDisabledUnlessFilled from './createDisabledUnlessFilled.js';
import createFieldInput from './createFieldInput.js';
import createRecordTable from './createRecordTable.js';
import readLabState from './readLabState.js';
import writeLabState from './writeLabState.js';

const DOWNLOAD = `${LAB_API}.${HOST_OPERATIONS.download}` as const;

/***
 * List the source files of one result collection and request a short-lived signed link for one of
 * them. The host decides access; no permanent address is stored or shown.
 */
export default function createDownloadSection(id: string, files: LabList): LabSection {
  const table = createRecordTable(`${id}-table`, files, [
    'subject_id',
    'media_type',
    'captured_at',
    'recorded_by',
    'checksum',
  ]);
  const select = createFieldInput(id, {
    name: 'uri',
    label: 'File (checksum)',
    required: true,
    source: { ...files, labelField: 'checksum', valueField: 'uri' },
  });
  const requestId = `${id}-request`;
  const linkId = `${id}-link`;
  const statusId = `${id}-status`;
  const link = `${id}.url`;
  const result = `${LAB_STATE}.${id}.download`;
  const url = { capability: DOWNLOAD, result, path: 'data.url' } as const;
  const selection = select.bindings[select.node.id];

  return {
    node: {
      id,
      type: 'Card',
      props: {
        title: 'Source files',
        description: 'Get a private download link. It expires after a few minutes.',
      },
      children: [
        table.node,
        select.node,
        { id: requestId, type: 'Button', props: { children: 'Get download link' } },
        {
          id: linkId,
          type: 'Link',
          props: { children: 'Download file', href: '', target: '_blank', disabled: true },
        },
        createTextNode(statusId, '', 'bodySmall'),
      ],
    },
    bindings: {
      ...table.bindings,
      ...(selection === undefined
        ? {}
        : {
            [select.node.id]: {
              ...selection,
              events: {
                // Another selection must not keep the link of the previous file.
                valueChange: [...(selection.events?.valueChange ?? []), writeLabState(link)],
              },
            },
          }),
      [requestId]: {
        componentId: requestId,
        componentType: 'Button',
        props: { disabled: { value: createDisabledUnlessFilled([`${id}.draft.uri`]) } },
        events: {
          press: [
            writeLabState(link),
            {
              target: {
                capability: DOWNLOAD,
                input: { uri: readLabState(`${id}.draft.uri`) },
                result,
              },
            },
            writeLabState(link, url, { source: url, operator: 'exists' }),
          ],
        },
      },
      [linkId]: {
        componentId: linkId,
        componentType: 'Link',
        props: {
          href: {
            value: { kind: 'fallback', value: readLabState(link), fallback: literal('') },
          },
          disabled: { value: createDisabledUnlessFilled([link]) },
        },
      },
      [statusId]: {
        componentId: statusId,
        componentType: 'Text',
        props: {
          text: {
            value: {
              kind: 'lookup',
              source: {
                kind: 'fallback',
                value: { capability: 'runtime.eventOperation', path: 'capability' },
                fallback: literal(''),
              },
              cases: [
                {
                  key: DOWNLOAD,
                  value: {
                    kind: 'lookup',
                    source: {
                      kind: 'fallback',
                      value: { capability: 'runtime.eventOperation', path: 'status' },
                      fallback: literal(''),
                    },
                    cases: [
                      {
                        key: 'error',
                        value: literal('No link was issued. Check your access to this file.'),
                      },
                    ],
                    fallback: literal(''),
                  },
                },
              ],
              fallback: literal(''),
            },
          },
        },
      },
    },
  };
}
