import { composeUwmHostApiDefinition } from '@ankhorage/projects';
import type { InternalRestApiDefinition } from '@ankhorage/contracts/data';

/***
 * Compose the published trusted Urban Water Monitor host operations into the one database API.
 */
export default function composeDataExchangeApi(
  api: InternalRestApiDefinition,
): InternalRestApiDefinition {
  return composeUwmHostApiDefinition(api);
}
