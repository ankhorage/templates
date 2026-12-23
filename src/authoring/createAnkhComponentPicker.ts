import type { BindingInputMap, ComponentDataBinding, UiNode } from '@ankhorage/contracts';

import { createComponentNode } from '../features/component-authoring/domain/createComponentNode.js';
import { createComponentPickerCatalog } from '../features/component-authoring/domain/createComponentPickerCatalog.js';
import type { ComponentPickerCatalogEntry } from '../types/component-authoring.js';
import type {
  AnkhComponentPicker,
  AnkhComponentPickerPlacement,
  CreateAnkhComponentPickerInput,
} from '../types/component-picker.js';
import type { InsertManifestUiNodeInput } from '../types/manifest-authoring.js';
import { isValidManifestIdentity } from '../utils/isValidManifestIdentity.js';

import { toStructureValue } from './toStructureValue.js';

const PICKER_ID = 'ankh-component-picker';

/***
 * Compose the searchable component picker as manifest nodes and bindings. Selecting a component
 * submits one `InsertManifestUiNodeInput` through the host's capability; the capability owner
 * validates the placement. The host owns the search query and recomposes the picker when it changes.
 * Without mutation authority or a placement, the picker only states why it is unavailable.
 */
export function createAnkhComponentPicker(
  input: CreateAnkhComponentPickerInput,
): AnkhComponentPicker {
  const { mutation, placement, search } = input;
  if (mutation === undefined) {
    return unavailable('The host has not supplied a node insertion capability.');
  }
  if (placement === undefined) {
    return unavailable('The host has not supplied a destination for the new component.');
  }
  if (!isValidManifestIdentity(placement.nodeId)) {
    return unavailable('The host has not supplied a valid identity for the new component.');
  }

  const items = matchingEntries(search.value).map((entry) =>
    createItem(entry, placement, mutation),
  );
  const searchControl = createSearch(search);
  return {
    availability: 'available',
    bindings: Object.fromEntries(
      [searchControl, ...items].map(({ binding }) => [binding.componentId, binding] as const),
    ),
    node: {
      id: PICKER_ID,
      type: 'View',
      children: [
        searchControl.node,
        items.length === 0
          ? emptyState('No matching components', 'Try another search term.')
          : {
              id: `${PICKER_ID}-grid`,
              type: 'Grid',
              props: { gap: 'm', minItemWidth: 220 },
              children: items.map(({ node }) => node),
            },
      ],
    },
  };
}

/*** Show the host's query and hand each change to the host's search capability. */
function createSearch({ capability, input, value }: CreateAnkhComponentPickerInput['search']): {
  readonly binding: ComponentDataBinding;
  readonly node: UiNode;
} {
  const id = `${PICKER_ID}-search`;
  const nextValue = { capability: 'searchInput.valueChange', path: 'payload.value' } as const;
  return {
    binding: {
      componentId: id,
      componentType: 'SearchInput',
      events: { valueChange: [{ target: { capability, input: { ...input, value: nextValue } } }] },
    },
    node: { id, type: 'SearchInput', props: { placeholder: 'Search components', value } },
  };
}

/*** Keep catalog entries whose label, type, category, or description contains the trimmed query. */
function matchingEntries(search: string): readonly ComponentPickerCatalogEntry[] {
  const query = search.trim().toLowerCase();
  return createComponentPickerCatalog().filter(({ category, description, label, type }) =>
    [label, type, category, description ?? ''].some((text) => text.toLowerCase().includes(query)),
  );
}

/*** Present one component as a card that submits its insertion request when pressed. */
function createItem(
  entry: ComponentPickerCatalogEntry,
  placement: AnkhComponentPickerPlacement,
  mutation: NonNullable<CreateAnkhComponentPickerInput['mutation']>,
): { readonly binding: ComponentDataBinding; readonly node: UiNode } {
  const id = `${PICKER_ID}-item-${entry.type}`;
  return {
    binding: {
      componentId: id,
      componentType: 'Card',
      events: {
        press: [
          {
            target: {
              capability: mutation.capability,
              input: { ...mutation.input, ...insertionInput(entry.type, placement) },
            },
          },
        ],
      },
    },
    node: {
      id,
      type: 'Card',
      props: {
        eyebrow: entry.category,
        title: entry.label,
        ...(entry.description === undefined ? {} : { description: entry.description }),
      },
    },
  };
}

/*** Serialize the published insertion input of one component as literal binding expressions. */
function insertionInput(type: string, placement: AnkhComponentPickerPlacement): BindingInputMap {
  const { index, nodeId, parentId, screenId, slot } = placement;
  const created = createComponentNode({ id: nodeId, type });
  if (!created.ok) throw new Error(`Cannot construct "${type}": ${created.reason}.`);
  const insertion: InsertManifestUiNodeInput = {
    index,
    node: created.node,
    parentId,
    screenId,
    ...(slot === undefined ? {} : { slot }),
  };
  return Object.fromEntries(
    Object.entries(insertion).map(([key, value]) => [
      key,
      { kind: 'literal' as const, value: toStructureValue(value) },
    ]),
  );
}

/*** State why no component can be inserted, without rendering any insertion control. */
function unavailable(reason: string): AnkhComponentPicker {
  return {
    availability: 'unavailable',
    bindings: {},
    node: emptyState('Component picker unavailable', reason),
    reason,
  };
}

/*** Explain an empty picker through the published empty-state component. */
function emptyState(title: string, description: string): UiNode {
  return { id: `${PICKER_ID}-empty`, type: 'EmptyState', props: { description, title } };
}
