import type { StructureMutation } from '@ankhorage/structure';
import { isRecord } from '@ankhorage/utility/object';

/*** Verify a resolved event payload shape before Structure evaluates its path or operation fields. */
export function isStructureMutation(value: unknown): value is StructureMutation {
  if (!isRecord(value) || !Array.isArray(value.path) || !value.path.every(isPathSegment))
    return false;
  if (value.kind === 'set') return Object.hasOwn(value, 'value');
  if (value.kind === 'unset') return true;
  if (value.kind === 'rename-key')
    return typeof value.fromKey === 'string' && typeof value.toKey === 'string';
  return (
    value.kind === 'move-ordered-list-item' &&
    Array.isArray(value.expectedList) &&
    Number.isInteger(value.destinationIndex) &&
    Number.isInteger(value.sourceIndex)
  );
}

/*** Accept only string paths because Structure mutation paths are serialized ZORA event values. */
function isPathSegment(value: unknown): value is string {
  return typeof value === 'string';
}
