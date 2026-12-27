import type {
  ComponentDataBinding,
  ComponentDataBindingRegistry,
  UiNode,
} from '@ankhorage/contracts';

import { createTextNode } from '../../../../../../../internal/createTextNode.js';
import type { FormField, ScienceSection } from '../types/sampling.js';
import literal from './literal.js';
import setState from './setState.js';
import stateRef from './stateRef.js';

/*** Create the controlled inputs of one form; entries live below `forms.<formId>`. */
export default function createFormSection(
  formId: string,
  fields: readonly FormField[],
): ScienceSection {
  const controls = fields.map((field) => createControl(formId, field));
  return {
    nodes: controls.flatMap(({ nodes }) => nodes),
    bindings: Object.fromEntries(
      controls.map(({ binding }) => [binding.componentId, binding]),
    ) satisfies ComponentDataBindingRegistry,
  };
}

/*** Create one labelled text input or selection bound to its form entry. */
function createControl(
  formId: string,
  field: FormField,
): { readonly nodes: readonly UiNode[]; readonly binding: ComponentDataBinding } {
  const id = `uwm-${formId}-${field.name}`;
  const path = `forms.${formId}.${field.name}`;
  const select = field.options !== undefined;
  const componentType = select ? 'Select' : 'TextInput';
  const eventType = select ? 'select.valueChange' : 'textInput.changeText';
  const binding: ComponentDataBinding = {
    componentId: id,
    componentType,
    props: {
      value: { value: { kind: 'fallback', value: stateRef(path), fallback: literal('') } },
      ...(field.options === undefined ? {} : { options: { value: field.options } }),
    },
    events: {
      [select ? 'valueChange' : 'changeText']: [
        setState(path, { capability: eventType, path: 'payload.value' }),
      ],
    },
  };
  if (select) {
    const props = { label: field.label, placeholder: 'Select', options: [], searchable: true };
    return { nodes: [{ id, type: componentType, props }], binding };
  }
  const props = {
    placeholder: field.placeholder ?? field.label,
    ...(field.multiline === true ? { multiline: true } : {}),
  };
  const label = createTextNode(`${id}-label`, field.label, 'bodySmall');
  return { nodes: [label, { id, type: componentType, props }], binding };
}
