import { literal } from '../../utils/literal.js';
import { MAXIMUM_FILE_BYTES } from '../constants/hostOperations.js';
import type { LabSection } from '../types/laboratory.js';
import readLabState from './readLabState.js';
import writeLabState from './writeLabState.js';

/***
 * Create a picker that keeps the selected local file as the form draft. The bytes are read by the
 * app runtime when the file is sent; nothing is parsed or stored by the screen.
 */
export default function createFilePicker(
  formId: string,
  label: string,
  mediaTypes: readonly string[],
): LabSection {
  const id = `${formId}-file`;
  const draft = `${formId}.draft.file`;
  return {
    node: {
      id,
      type: 'Uploader',
      props: {
        label,
        type: 'file',
        accept: mediaTypes.join(','),
        maxSizeBytes: MAXIMUM_FILE_BYTES,
      },
    },
    bindings: {
      [id]: {
        componentId: id,
        componentType: 'Uploader',
        props: {
          value: {
            value: { kind: 'fallback', value: readLabState(draft), fallback: literal(null) },
          },
        },
        events: {
          valueChange: [
            writeLabState(draft, { capability: 'uploader.valueChange', path: 'payload.value' }),
          ],
        },
      },
    },
  };
}
