import type { ComponentDataBinding, UiNode } from '@ankhorage/contracts';

/*** Show Runtime's own failure message when a host request is rejected. */
export function createAnkhAuthoringFeedback(id: string): {
  readonly binding: ComponentDataBinding;
  readonly node: UiNode;
} {
  return {
    binding: {
      componentId: id,
      componentType: 'Text',
      props: {
        text: {
          value: {
            kind: 'fallback',
            value: { capability: 'runtime.eventOperation', path: 'errorMessage' },
            fallback: { kind: 'literal', value: '' },
          },
        },
      },
    },
    node: { id, type: 'Text' },
  };
}
