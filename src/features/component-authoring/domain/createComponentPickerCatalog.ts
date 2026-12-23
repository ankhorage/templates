import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

import type { ComponentPickerCatalogEntry } from '../../../types/component-authoring.js';
import { readSupportedComponent } from '../utils/readSupportedComponent.js';

/*** List every authorable component for a picker, ordered by label and then component type. */
export function createComponentPickerCatalog(): readonly ComponentPickerCatalogEntry[] {
  return Object.keys(ZORA_COMPONENT_META)
    .flatMap((type) => {
      const component = readSupportedComponent(type);
      if (component === undefined) return [];
      const { blueprint, category, description } = component;
      return [
        {
          category,
          ...(description === undefined ? {} : { description }),
          ...(blueprint.icon === undefined ? {} : { icon: { ...blueprint.icon } }),
          label: blueprint.label,
          type,
        },
      ];
    })
    .sort(
      (left, right) => left.label.localeCompare(right.label) || left.type.localeCompare(right.type),
    );
}
