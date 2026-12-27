import type { BindingCondition, BindingExpression } from '@ankhorage/contracts';

import { createTextNode } from '../../../../../../internal/createTextNode.js';
import { literal } from '../../utils/literal.js';
import { IMPORT_MEDIA_TYPES } from '../constants/hostOperations.js';
import { LAB_HOST_OPERATIONS, LAB_STATE } from '../constants/laboratory.js';
import type { LabList, LabSection } from '../types/laboratory.js';
import createDisabledUnlessFilled from './createDisabledUnlessFilled.js';
import createFilePicker from './createFilePicker.js';
import createLabList from './createLabList.js';
import readLabState from './readLabState.js';
import writeLabState from './writeLabState.js';

const CAPABILITY = LAB_HOST_OPERATIONS.labImport;

/***
 * Create the CSV or XLSX laboratory import. The host parses, validates and stores; the screen only
 * reports what the host confirmed. A partial import has no public error code, but its typed failure
 * detail confirms that some rows may have been stored, including when the count is zero.
 */
export default function createImportForm(results: LabList): LabSection {
  const id = 'lab-import-form';
  const result = `${LAB_STATE}.${id}.write`;
  const submitId = `${id}-send`;
  const statusId = `${id}-status`;
  const rejectedRowsId = `${id}-rejected-rows`;
  const rejectedRowId = `${rejectedRowsId}-row`;
  const reloadId = `${id}-reload`;
  const picker = createFilePicker(id, 'CSV or XLSX file', IMPORT_MEDIA_TYPES);
  const confirmed: BindingCondition = {
    source: { capability: CAPABILITY, result },
    operator: 'exists',
  };

  return {
    node: {
      id,
      type: 'Card',
      props: {
        title: 'Import laboratory results',
        description:
          'The first row names result fields such as sample_id, pollutant_id, value_state, raw_value, value, unit, lod, loq, uncertainty, method and lab_name. At most 1000 rows from the first sheet and 10 MiB. Write XLSX dates as text.',
      },
      children: [
        picker.node,
        { id: submitId, type: 'Button', props: { children: 'Import file' } },
        createTextNode(statusId, '', 'bodySmall'),
        {
          id: rejectedRowsId,
          type: 'View',
          props: { gap: 'xs' },
          repeat: {
            source: { capability: 'runtime.eventOperation', path: 'failureDetail.rejectedRows' },
            itemAlias: 'rejectedRow',
          },
          children: [createTextNode(rejectedRowId, '', 'bodySmall')],
        },
        { id: reloadId, type: 'Button', props: { children: 'Reload results' } },
      ],
    },
    bindings: {
      ...picker.bindings,
      [submitId]: {
        componentId: submitId,
        componentType: 'Button',
        props: { disabled: { value: createDisabledUnlessFilled([`${id}.draft.file.uri`]) } },
        events: {
          press: [
            {
              target: {
                capability: CAPABILITY,
                input: { body: readLabState(`${id}.draft.file`) },
                result,
              },
            },
            // Only a confirmed import may replace the outcome of the request with later actions.
            { target: createLabList(results), when: confirmed },
            writeLabState(`${id}.draft`, undefined, confirmed),
          ],
        },
      },
      [reloadId]: {
        componentId: reloadId,
        componentType: 'Button',
        events: { press: [{ target: createLabList(results) }] },
      },
      [statusId]: {
        componentId: statusId,
        componentType: 'Text',
        props: { text: { value: createImportStatus(result) } },
      },
      [rejectedRowId]: {
        componentId: rejectedRowId,
        componentType: 'Text',
        props: {
          text: {
            value: {
              kind: 'string',
              parts: [literal('Rejected row: '), { capability: 'context.item' }],
            },
          },
        },
      },
    },
  };
}

/*** Show confirmed imports and declared failure details without turning zero into absence. */
function createImportStatus(result: string): BindingExpression {
  const operation = (path: string): BindingExpression => ({
    capability: 'runtime.eventOperation',
    path,
  });
  const incomplete: BindingExpression = {
    kind: 'fallback',
    value: {
      kind: 'string',
      parts: [
        literal('Import failed after partially storing '),
        operation('failureDetail.importedCount'),
        literal(' records. Failed row: '),
        operation('failureDetail.failedRow'),
        literal('.'),
      ],
    },
    fallback: literal(
      'Import not confirmed. It may be incomplete and some rows may already be stored. Reload the results and compare them with the file before importing again.',
    ),
  };
  const failure: BindingExpression = {
    kind: 'lookup',
    source: operation('errorCode'),
    cases: [
      {
        key: 'import_rejected',
        value: {
          kind: 'string',
          parts: [
            literal(
              'Import rejected, nothing was stored. Check the rejected row numbers, column names, required values and referenced IDs.',
            ),
          ],
        },
      },
      {
        key: 'invalid_file',
        value: literal('File not accepted, nothing was stored. Choose a CSV or XLSX file.'),
      },
    ],
    fallback: incomplete,
  };
  const request: BindingExpression = {
    kind: 'lookup',
    source: operation('capability'),
    cases: [
      {
        key: CAPABILITY,
        value: {
          kind: 'lookup',
          source: operation('status'),
          cases: [
            { key: 'loading', value: literal('Importing…') },
            { key: 'error', value: failure },
          ],
          fallback: literal(''),
        },
      },
    ],
    fallback: literal(''),
  };
  return {
    kind: 'fallback',
    value: {
      kind: 'string',
      parts: [
        literal('Imported rows: '),
        { capability: CAPABILITY, result, path: 'data.imported' },
      ],
    },
    fallback: request,
  };
}
