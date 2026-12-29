import type { DataExchangeFeature } from '../../types/dataExchange.js';
import { createDetailHeader } from '../../utils/createDetailHeader.js';
import { createNavigateAction } from '../../utils/createNavigateAction.js';
import { createNode } from '../../utils/createNode.js';
import { createPage } from '../../utils/createPage.js';
import { createPressAction } from '../../utils/createPressAction.js';
import { OFFICIAL_SOURCE_OPERATIONS } from './constants/operations.js';
import { createOfficialSourceScreen } from './createOfficialSourceScreen.js';

/*** Compose the official-source overview and details from the approved source-status design reference. */
export function createOfficialSourcesFeature(): DataExchangeFeature {
  const screens = OFFICIAL_SOURCE_OPERATIONS.map(createOfficialSourceScreen);
  const header = createDetailHeader('official-sources', 'Official data sources', '/profile');
  const links = screens.map(({ screen }) =>
    createPressAction({
      id: `${screen.id}-open`,
      type: 'Button',
      props: { children: screen.title, variant: 'outline' },
      actions: [createNavigateAction(`/data/official/${screen.id}`)],
    }),
  );
  return {
    screens: {
      'official-sources': createPage(
        {
          id: 'official-sources',
          title: 'Official data sources',
          description: 'Source status, evidence and provenance.',
        },
        [
          header.node,
          createNode('Text', 'official-sources-description', {
            text: 'Retrieve bounded source details through the configured host. No source is assumed connected until it responds. Measurements, models, site and dataset metadata, and geodata remain distinct. Supported NAWA Trend, BAFU Hydrology, SwissMetNet and uniquely identified Datalakes observations require explicit confirmation before storage.',
          }),
          createNode(
            'Grid',
            'official-sources-operations',
            { minItemWidth: 280, gap: 'm' },
            links.map(({ node }) => node),
          ),
        ],
      ),
      ...Object.fromEntries(screens.map(({ screen }) => [screen.id, screen])),
    },
    routes: [
      {
        name: 'official-sources',
        path: '/data/official',
        expoRouterPath: 'data/official',
        screenId: 'official-sources',
      },
      ...screens.map(({ screen }) => ({
        name: screen.id,
        path: `/data/official/${screen.id}`,
        expoRouterPath: `data/official/${screen.id}`,
        screenId: screen.id,
      })),
    ],
    dataBindings: Object.assign(
      {},
      header.bindings,
      ...links.map(({ bindings }) => bindings),
      ...screens.map(({ dataBindings }) => dataBindings),
    ),
  };
}
