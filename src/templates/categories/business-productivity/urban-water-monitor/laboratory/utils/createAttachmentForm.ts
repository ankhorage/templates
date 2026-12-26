import type { BindingCondition, BindingExpression, EventBinding } from '@ankhorage/contracts';

import { createTextNode } from '../../../../../../internal/createTextNode.js';
import { literal } from '../../utils/literal.js';
import { HOST_OPERATIONS, SOURCE_FILE_MEDIA_TYPES } from '../constants/hostOperations.js';
import { LAB_API, LAB_STATE } from '../constants/laboratory.js';
import type { LabField, LabList, LabSection } from '../types/laboratory.js';
import createDisabledUnlessFilled from './createDisabledUnlessFilled.js';
import createFieldInput from './createFieldInput.js';
import createFilePicker from './createFilePicker.js';
import createLabList from './createLabList.js';
import readLabState from './readLabState.js';
import writeLabState from './writeLabState.js';

const UPLOAD = `${LAB_API}.${HOST_OPERATIONS.upload}` as const;
const CREATE = `${LAB_API}.media.create` as const;

/***
 * Create the private upload of a source file for a result: the host stores the bytes, then the
 * returned reference is recorded. Success is reported only when both steps are confirmed.
 */
export default function createAttachmentForm(
  id: string,
  collection: 'uwm_bioassay_results' | 'uwm_lab_results',
  results: LabList,
  files: LabList,
): LabSection {
  const fields: readonly LabField[] = [
    {
      name: 'subject_id',
      label: 'Result',
      required: true,
      source: { ...results, labelField: 'source_record_id' },
    },
    { name: 'captured_at', label: 'File date', kind: 'date', required: true },
  ];
  const picker = createFilePicker(id, 'Source file', SOURCE_FILE_MEDIA_TYPES);
  const inputs = fields.map((field) => createFieldInput(id, field));
  const submitId = `${id}-send`;
  const statusId = `${id}-status`;

  return {
    node: {
      id,
      type: 'Card',
      props: {
        title: 'Upload a source file',
        description: 'The file is stored privately and linked to one result. At most 10 MiB.',
      },
      children: [
        picker.node,
        ...inputs.map(({ node }) => node),
        { id: submitId, type: 'Button', props: { children: 'Upload file' } },
        createTextNode(statusId, '', 'bodySmall'),
      ],
    },
    bindings: {
      ...picker.bindings,
      ...Object.assign({}, ...inputs.map(({ bindings }) => bindings)),
      [submitId]: {
        componentId: submitId,
        componentType: 'Button',
        props: {
          disabled: {
            value: createDisabledUnlessFilled(
              ['file.uri', ...fields.map(({ name }) => name)].map((name) => `${id}.draft.${name}`),
            ),
          },
        },
        events: { press: createUploadActions(id, collection, files) },
      },
      [statusId]: {
        componentId: statusId,
        componentType: 'Text',
        props: {
          text: {
            value: {
              kind: 'lookup',
              source: readLabState(`${id}.status`),
              cases: [
                { key: 'saving', value: literal('Uploading…') },
                { key: 'saved', value: literal('File stored and linked.') },
                {
                  key: 'upload_failed',
                  value: literal('Upload failed. Check the file type, size and your access.'),
                },
                {
                  key: 'failed',
                  value: literal('The file was stored but not linked to the result. Try again.'),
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

/*** Upload the file, record its reference and report which of the two steps failed. */
function createUploadActions(
  id: string,
  collection: string,
  files: LabList,
): readonly EventBinding[] {
  const upload = `${LAB_STATE}.${id}.upload`;
  const write = `${LAB_STATE}.${id}.write`;
  const uploaded = (path: string): BindingExpression => ({
    capability: UPLOAD,
    result: upload,
    path: `data.${path}`,
  });
  const stored: BindingCondition = { source: uploaded('uri'), operator: 'exists' };
  const status = (value: string, when?: BindingCondition): EventBinding =>
    writeLabState(`${id}.status`, literal(value), when);
  const linked: BindingCondition = {
    source: readLabState(`${id}.status`),
    operator: 'eq',
    value: literal('saved'),
  };

  return [
    status('saving'),
    {
      target: {
        capability: UPLOAD,
        input: { body: readLabState(`${id}.draft.file`) },
        result: upload,
      },
    },
    {
      target: {
        capability: CREATE,
        input: {
          body: {
            kind: 'object',
            fields: {
              subject_collection: literal(collection),
              subject_id: readLabState(`${id}.draft.subject_id`),
              captured_at: readLabState(`${id}.draft.captured_at`),
              uri: uploaded('uri'),
              media_type: uploaded('media_type'),
              checksum: uploaded('checksum'),
            },
          },
        },
        result: write,
      },
      when: stored,
    },
    status('saved', { source: { capability: CREATE, result: write }, operator: 'exists' }),
    status('failed', { source: { capability: CREATE, result: write }, operator: 'notExists' }),
    // Last, because a skipped record write may still hold the result of an earlier upload.
    status('upload_failed', { source: uploaded('uri'), operator: 'notExists' }),
    { target: createLabList(files), when: linked },
    writeLabState(`${id}.draft`, undefined, linked),
  ];
}
