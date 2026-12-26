import type {
  BindingExpression,
  BindingInvocation,
  ComponentDataBindingRegistry,
  EventBinding,
} from '@ankhorage/contracts';

import { createTextNode } from '../../../../../../../internal/createTextNode.js';
import { MAXIMUM_UPLOAD_BYTES, FILE_UPLOAD_OPERATION, UPLOAD_KINDS } from '../constants/files.js';
import { API_PREFIX, STATE_NAMESPACE } from '../constants/sampling.js';
import type { ScienceSection } from '../types/sampling.js';
import literal from './literal.js';
import setState from './setState.js';

/*** Entries of a form that name the privately stored file, as the upload service returns them. */
const REFERENCE_FIELDS = ['uri', 'media_type', 'checksum'] as const;

/***
 * Create the photo and file pickers of a form. A chosen file is uploaded at once and its private
 * reference joins the form entries only after the service stored it.
 */
export default function createUploadSection(formId: string): ScienceSection {
  const statusId = `uwm-${formId}-upload-status`;
  const uploaders = UPLOAD_KINDS.map((kind) => ({
    ...kind,
    id: `uwm-${formId}-upload-${kind.type}`,
  }));
  const events = createUploadEvents(formId);
  const bindings: ComponentDataBindingRegistry = Object.fromEntries([
    ...uploaders.map(({ id }) => [
      id,
      { componentId: id, componentType: 'Uploader', events: { uploadRequest: events } },
    ]),
    [
      statusId,
      {
        componentId: statusId,
        componentType: 'Text',
        props: { text: { value: createUploadStatus(uploaders.map(({ id }) => id)) } },
      },
    ],
  ]);
  return {
    nodes: [
      ...uploaders.map(({ id, type, label, accept }) => ({
        id,
        type: 'Uploader',
        props: {
          type,
          accept,
          presentation: 'button',
          actionLabel: label,
          maxSizeBytes: MAXIMUM_UPLOAD_BYTES,
        },
      })),
      createTextNode(statusId, '', 'bodySmall'),
    ],
    bindings,
  };
}

/*** Forget an earlier reference first, so a failed upload can never leave the previous file behind. */
function createUploadEvents(formId: string): readonly EventBinding[] {
  const capability = `${API_PREFIX}.${FILE_UPLOAD_OPERATION}` as const;
  const result = `${STATE_NAMESPACE}.upload.${formId}`;
  const upload: BindingInvocation = {
    capability,
    result,
    input: { body: { capability: 'uploader.uploadRequest', path: 'payload.asset' } },
  };
  const stored = {
    operator: 'exists',
    source: { capability, result, path: 'data.uri' },
  } as const;
  return [
    ...REFERENCE_FIELDS.map((field) => ({
      target: {
        capability: 'state.delete' as const,
        input: { path: literal(`${STATE_NAMESPACE}.forms.${formId}.${field}`) },
      },
    })),
    { target: upload },
    ...REFERENCE_FIELDS.map((field) => ({
      ...setState(`forms.${formId}.${field}`, { capability, result, path: `data.${field}` }),
      when: stored,
    })),
  ];
}

/*** Report the upload; storing the reference entries only ever follows a stored file. */
function createUploadStatus(uploaderIds: readonly string[]): BindingExpression {
  const stored = literal('File stored privately. Save the record to link it.');
  const byCapability: BindingExpression = {
    kind: 'lookup',
    source: { capability: 'runtime.eventOperation', path: 'capability' },
    cases: [
      {
        key: `${API_PREFIX}.${FILE_UPLOAD_OPERATION}`,
        value: {
          kind: 'lookup',
          source: { capability: 'runtime.eventOperation', path: 'status' },
          cases: [
            { key: 'loading', value: literal('Uploading…') },
            { key: 'success', value: stored },
            { key: 'error', value: literal('Not stored. The service did not accept this file.') },
          ],
          fallback: literal(''),
        },
      },
      { key: 'state.set', value: stored },
    ],
    fallback: literal(''),
  };
  return {
    kind: 'lookup',
    source: { capability: 'runtime.eventOperation', path: 'nodeId' },
    cases: uploaderIds.map((key) => ({ key, value: byCapability })),
    fallback: literal(''),
  };
}
