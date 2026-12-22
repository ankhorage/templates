import type { StructureMutation } from '@ankhorage/structure';

/*** Keep only canonical Structure fields so host context never becomes part of the mutation. */
export function toStructureMutation(
  request: StructureMutation,
  path: readonly string[],
): StructureMutation {
  switch (request.kind) {
    case 'set':
      return { kind: request.kind, path, value: request.value };
    case 'unset':
      return { kind: request.kind, path };
    case 'rename-key':
      return { fromKey: request.fromKey, kind: request.kind, path, toKey: request.toKey };
    case 'move-ordered-list-item':
      return {
        destinationIndex: request.destinationIndex,
        expectedList: request.expectedList,
        kind: request.kind,
        path,
        sourceIndex: request.sourceIndex,
      };
  }
}
