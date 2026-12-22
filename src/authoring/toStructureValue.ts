import type { StructureValue } from '@ankhorage/structure';
import { isRecord } from '@ankhorage/utility/object';

/*** Convert serializable Contracts-owned authoring data to Structure's JSON-safe value boundary. */
export function toStructureValue(value: unknown): StructureValue {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return value;
  if (typeof value === 'number') {
    if (Number.isFinite(value)) return value;
    throw new Error('Structure accepts only finite numbers.');
  }
  if (Array.isArray(value)) return value.map(toStructureValue);
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, toStructureValue(entry)]),
    );
  }
  throw new Error('Structure accepts only serializable Contracts values.');
}
