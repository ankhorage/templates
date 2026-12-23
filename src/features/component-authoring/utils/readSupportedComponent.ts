import { readOwnProperty } from '@ankhorage/utility/object';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

/***
 * Resolve published metadata only for components that may be authored: a direct manifest node with a
 * blueprint and no manifest policy restricting its availability.
 */
export function readSupportedComponent(type: string) {
  const meta = readOwnProperty<(typeof ZORA_COMPONENT_META)[string]>(ZORA_COMPONENT_META, type);
  if (!meta?.directManifestNode || meta.manifestPolicy !== undefined) return undefined;
  const { blueprint } = meta;
  return blueprint === undefined ? undefined : { ...meta, blueprint };
}
