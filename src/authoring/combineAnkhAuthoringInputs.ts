import type { AnkhAuthoringInputFragment } from '../types/ankh-authoring-inputs.js';

/*** Merge sibling input fragments while preserving their order. */
export function combineAnkhAuthoringInputs(
  fragments: readonly AnkhAuthoringInputFragment[],
): AnkhAuthoringInputFragment {
  return {
    bindings: Object.fromEntries(fragments.flatMap(({ bindings }) => Object.entries(bindings))),
    inputs: fragments.flatMap(({ inputs }) => inputs),
    nodes: fragments.flatMap(({ nodes }) => nodes),
  };
}
