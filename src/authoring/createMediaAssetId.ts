import type { MediaAssetRegistry } from '@ankhorage/contracts';
import { readOwnProperty } from '@ankhorage/utility/object';
import { slugifyAscii } from '@ankhorage/utility/string';

/*** Create a slug-like media id from a name that is unique within the keyed registry. */
export function createMediaAssetId(name: string, registry: MediaAssetRegistry = {}): string {
  const base = slugifyAscii(name) || 'media';
  const isFree = (id: string): boolean => !readOwnProperty(registry, id);
  if (isFree(base)) return base;
  const suffix = Array.from({ length: Object.keys(registry).length + 1 }, (_, i) => i + 2).find(
    (candidate) => isFree(`${base}-${candidate}`),
  );
  return `${base}-${suffix}`;
}
