import {
  type StructureDescriptor,
  type StructureObjectField,
  type StructureValue,
  validateValue,
} from '@ankhorage/structure';
import { isRecord, readOwnProperty } from '@ankhorage/utility/object';

import type { AnkhBindingPosition } from '../types/ankh-binding-positions.js';

import { resolveContractReference } from './resolveContractReference.js';

/***
 * Walk a draft value along its published Contracts descriptor. Only positions the contract names are
 * visited, so literal data is never mistaken for an expression. `lock` decides whether everything
 * below a position is held unchanged.
 */
export function collectAnkhBindingPositions(
  descriptor: StructureDescriptor,
  value: StructureValue,
  lock: (position: AnkhBindingPosition) => boolean = () => false,
): readonly AnkhBindingPosition[] {
  const visit = (
    current: StructureDescriptor,
    currentValue: StructureValue,
    path: readonly string[],
    locked: boolean,
    definition?: string,
  ): readonly AnkhBindingPosition[] => {
    if (current.kind === 'ref') {
      const resolved = resolveContractReference(current);
      // The outermost name identifies the position; a union variant may be a reference itself.
      return resolved ? visit(resolved, currentValue, path, locked, definition ?? current.id) : [];
    }
    if (current.kind === 'union') {
      const matches = current.variants.filter(
        (variant) =>
          validateValue(variant, currentValue, { resolveReference: resolveContractReference }).ok,
      );
      const [match] = matches;
      return match && matches.length === 1
        ? visit(match, currentValue, path, locked, definition)
        : [{ definition, locked, path, value: currentValue }];
    }
    const position = { definition, descriptor: current, locked, path, value: currentValue };
    const below = locked || lock(position);
    const child = (next: StructureDescriptor, key: string, entry: StructureValue) =>
      visit(next, entry, [...path, key], below);
    if (current.kind === 'ordered-list' && Array.isArray(currentValue)) {
      const items: readonly StructureValue[] = currentValue;
      return [position, ...items.flatMap((item, index) => child(current.item, `${index}`, item))];
    }
    if (current.kind !== 'object' && current.kind !== 'value-map') return [position];
    if (!isRecord(currentValue)) return [position];
    return [
      position,
      ...Object.keys(currentValue).flatMap((key) => {
        const entry = readOwnProperty<StructureValue>(currentValue, key);
        const next =
          current.kind === 'value-map'
            ? current.value
            : readOwnProperty<StructureObjectField>(current.fields, key)?.value;
        return next === undefined || entry === undefined ? [] : child(next, key, entry);
      }),
    ];
  };
  return visit(descriptor, value, [], false);
}
