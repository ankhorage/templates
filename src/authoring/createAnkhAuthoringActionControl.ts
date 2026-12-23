import type { BindingInputMap, ComponentDataBinding, UiNode } from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';

/*** Create one button that submits exactly one host capability request when pressed. */
export function createAnkhAuthoringActionControl(control: {
  readonly capability: Capability['id'];
  readonly id: string;
  readonly input: BindingInputMap;
  readonly label: string;
}): { readonly binding: ComponentDataBinding; readonly node: UiNode } {
  const { capability, id, input, label } = control;
  return {
    binding: {
      componentId: id,
      componentType: 'Button',
      events: { press: [{ target: { capability, input } }] },
    },
    node: { id, type: 'Button', props: { children: label } },
  };
}
