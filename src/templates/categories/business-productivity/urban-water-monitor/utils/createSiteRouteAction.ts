import type { BindingExpression, EventBinding } from '@ankhorage/contracts';

import { DEFAULT_SITE_ID, DEMO_SITES } from '../constants/demoSites.js';

import { createLookup } from './createLookup.js';
import { literal } from './literal.js';

/*** Navigate to the detail route of whichever site the expression currently selects. */
export function createSiteRouteAction(siteId: BindingExpression): EventBinding {
  const route = createLookup(
    siteId,
    DEMO_SITES.map((site) => [site.id, literal(`/map/${site.id}`)] as const),
    `/map/${DEFAULT_SITE_ID}`,
  );
  return { target: { capability: 'navigator.navigate', input: { route } } };
}
