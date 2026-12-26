import type { ComponentDataBindingRegistry, ScreenRegistry, UiNode } from '@ankhorage/contracts';

import { DEFAULT_SITE_ID, DEMO_SITES } from '../constants/demoSites.js';
import { MEASUREMENTS } from '../constants/measurements.js';
import type { DemoSite } from '../types/demoSite.js';
import { createDetailHeader } from '../utils/createDetailHeader.js';
import { createNavigateAction } from '../utils/createNavigateAction.js';
import { createNode } from '../utils/createNode.js';
import { createPage } from '../utils/createPage.js';
import { createPressAction } from '../utils/createPressAction.js';
import { createSetStateAction } from '../utils/createSetStateAction.js';
import { createSiteMarker } from '../utils/createSiteMarker.js';
import { formatReading } from '../utils/formatReading.js';
import { literal } from '../utils/literal.js';

/*** Build one evidence screen and route for every site that has a marker. */
export function createSiteDetailFeature(): {
  readonly screens: ScreenRegistry;
  readonly bindings: ComponentDataBindingRegistry;
  readonly routes: readonly { name: string; path: string; screenId: string }[];
} {
  const pages = DEMO_SITES.map(createSiteScreen);
  return {
    screens: Object.fromEntries(pages.map(({ screen }) => [screen.id, screen])),
    bindings: Object.assign({}, ...pages.map((page) => page.bindings)),
    routes: pages.map(({ siteId, screen }) => ({
      name: `site-${siteId}`,
      path: `/map/${siteId}`,
      screenId: screen.id,
    })),
  };
}

/*** Create the evidence screen of one site with its own map position. */
function createSiteScreen(site: DemoSite) {
  const id = site.id === DEFAULT_SITE_ID ? 'site-detail' : `site-detail-${site.id}`;
  const header = createDetailHeader(id, site.name, '/map');
  const report = createPressAction({
    type: 'Button',
    id: `${id}-capture`,
    props: { children: 'Create field report', variant: 'solid', size: 'l' },
    actions: [
      createSetStateAction('capture.location', literal(site.id)),
      createNavigateAction('/capture'),
    ],
  });
  const results =
    site.kind === 'monitoring'
      ? createPressAction({
          type: 'Button',
          id: `${id}-results`,
          props: { children: 'View water quality results', variant: 'soft', size: 'l' },
          actions: [
            createSetStateAction('results.site', literal(site.id)),
            createNavigateAction('/results'),
          ],
        })
      : undefined;
  return {
    siteId: site.id,
    screen: createPage({ id, title: site.name, description: site.description }, [
      header.node,
      createNode('Text', `${id}-place`, {
        text: `${site.address} · updated ${site.updated}`,
        variant: 'bodySmall',
        emphasis: 'muted',
      }),
      createNode('Map', `${id}-map`, {
        camera: { center: { latitude: site.latitude, longitude: site.longitude }, zoom: 14 },
        markers: [createSiteMarker(site)],
        selectedMarkerId: site.id,
        showSelectedSummary: false,
        height: 240,
        accessibilityLabel: `Demo position of ${site.name}.`,
      }),
      createEvidence(id, site),
      createNode('Text', `${id}-provenance`, {
        text: `${site.description} Demo coordinates, not your location.`,
        variant: 'caption',
      }),
      report.node,
      ...(results ? [results.node] : []),
    ]),
    bindings: { ...header.bindings, ...report.bindings, ...results?.bindings },
  };
}

/*** List every measurement with its provenance, stating where none exists. */
function createEvidence(screenId: string, site: DemoSite): UiNode {
  return createNode('DescriptionList', `${screenId}-evidence`, {
    dividers: true,
    items: MEASUREMENTS.map((measurement) => ({
      id: measurement.key,
      label: `${measurement.label} · ${measurement.provenance}`,
      value: formatReading(site, measurement.key),
    })),
  });
}
