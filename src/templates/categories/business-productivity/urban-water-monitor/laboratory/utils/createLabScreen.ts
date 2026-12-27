import type { ComponentDataBindingRegistry, ScreenSpec, UiNode } from '@ankhorage/contracts';

import { createHeadingNode } from '../../../../../../internal/createHeadingNode.js';
import { createTextNode } from '../../../../../../internal/createTextNode.js';
import type { LabList, LabSection } from '../types/laboratory.js';
import createLabList from './createLabList.js';

/*** Assemble one scrollable laboratory screen from its sections and loaded collections. */
export default function createLabScreen(input: {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly lists: readonly LabList[];
  readonly sections: readonly LabSection[];
}): { readonly screen: ScreenSpec; readonly bindings: ComponentDataBindingRegistry } {
  const { id, title, description } = input;
  const children: readonly UiNode[] = [
    createHeadingNode(`${id}-title`, title, 1),
    createTextNode(`${id}-lead`, description, 'bodySmall'),
    ...input.sections.map(({ node }) => node),
  ];
  return {
    screen: {
      id,
      name: title,
      title,
      description,
      dataLoaders: input.lists.map(createLabList),
      root: {
        id: `${id}-root`,
        type: 'Screen',
        props: { width: 'wide', scroll: true },
        children: [...children],
      },
    },
    bindings: Object.assign({}, ...input.sections.map(({ bindings }) => bindings)),
  };
}
