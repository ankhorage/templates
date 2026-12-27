import type { ComponentDataBinding, UiNode } from '@ankhorage/contracts';

import type { UwmDraftField, UwmSection } from '../types/forms.js';
import readDraft from './readDraft.js';
import writeDraft from './writeDraft.js';

/*** Create text inputs and selects whose values are kept as session state drafts. */
export default function createDraftFields(fields: readonly UwmDraftField[]): UwmSection {
  return {
    nodes: fields.map(createFieldNode),
    dataBindings: Object.fromEntries(fields.map((field) => [field.id, bindField(field)])),
  };
}

/*** Create the control of one draft. */
function createFieldNode(field: UwmDraftField): UiNode {
  return 'options' in field
    ? {
        id: field.id,
        type: 'Select',
        props: { label: field.label, options: [...field.options], value: '' },
      }
    : { id: field.id, type: 'TextInput', props: { placeholder: field.placeholder, value: '' } };
}

/*** Show the stored draft and keep every change of the control. */
function bindField(field: UwmDraftField): ComponentDataBinding {
  const isSelect = 'options' in field;
  const event = isSelect ? 'valueChange' : 'changeText';
  const capability = isSelect ? 'select.valueChange' : 'textInput.changeText';
  return {
    componentId: field.id,
    componentType: isSelect ? 'Select' : 'TextInput',
    props: { value: { value: readDraft(field.draft) } },
    events: { [event]: [writeDraft(field.draft, { capability, path: 'payload.value' })] },
  };
}
