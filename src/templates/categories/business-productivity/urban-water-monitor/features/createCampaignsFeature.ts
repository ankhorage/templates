import type { ComponentDataBindingRegistry, ScreenRegistry } from '@ankhorage/contracts';

import { createBinding } from '../utils/createBinding.js';
import { createControl } from '../utils/createControl.js';
import { createDetailHeader } from '../utils/createDetailHeader.js';
import { createHeader } from '../utils/createHeader.js';
import { createLookup } from '../utils/createLookup.js';
import { createNavigateAction } from '../utils/createNavigateAction.js';
import { createNode } from '../utils/createNode.js';
import { createPage } from '../utils/createPage.js';
import { createPressAction } from '../utils/createPressAction.js';
import { createSetStateAction } from '../utils/createSetStateAction.js';
import { literal } from '../utils/literal.js';
import { readState } from '../utils/readState.js';

const CAMPAIGNS = [
  {
    slug: 'cleaner-rivers',
    id: 'campaign-cleaner-rivers',
    screenId: 'campaign-detail',
    group: 'active',
    status: 'Active',
    color: 'success',
    participants: '256',
    title: 'Cleaner Rivers Brighter Cities',
    description: 'Community action for healthier waterways',
    image: 'uwm-campaign-cleaner-rivers',
    alt: 'River lined with trees beside a city building',
  },
  {
    slug: 'storm-drain',
    id: 'campaign-storm-drain',
    screenId: 'campaign-storm-drain',
    group: 'active',
    status: 'Active',
    color: 'success',
    participants: '184',
    title: 'Adopt a Storm Drain',
    description: 'Keep our neighborhoods clean',
    image: 'uwm-campaign-storm-drain',
    alt: 'Iron storm drain cover set in cobblestones',
  },
  {
    slug: 'plastic-free',
    id: 'campaign-plastic-free',
    screenId: 'campaign-plastic-free',
    group: 'upcoming',
    status: 'Upcoming',
    color: 'info',
    participants: '92',
    title: 'Plastic-Free Waterways',
    description: 'Reduce plastic, protect habitats',
    image: 'uwm-campaign-plastic-free',
    alt: 'Plastic litter washed up among driftwood',
  },
  {
    slug: 'shoreline-survey',
    id: 'campaign-shoreline-survey',
    screenId: 'campaign-shoreline-survey',
    group: 'past',
    status: 'Past',
    color: 'neutral',
    participants: '61',
    title: 'Spring Shoreline Survey',
    description: 'Neighbors mapped shoreline conditions',
    image: 'uwm-campaign-shoreline-survey',
    alt: 'Calm river between wooded banks',
  },
] as const;

/*** Build the image-backed campaign list, its filters and one detail screen per campaign. */
export function createCampaignsFeature(): {
  readonly screens: ScreenRegistry;
  readonly bindings: ComponentDataBindingRegistry;
  readonly routes: readonly { name: string; path: string; screenId: string }[];
} {
  const selected = readState('campaigns.filter', 'all');
  const filter = createControl({
    type: 'SegmentedControl',
    id: 'campaign-filters',
    path: 'campaigns.filter',
    initial: 'all',
    props: {
      items: [
        { value: 'all', label: 'All' },
        { value: 'active', label: 'Active' },
        { value: 'past', label: 'Past' },
      ],
    },
  });
  const add = createPressAction({
    type: 'IconButton',
    id: 'campaigns-report',
    props: {
      iconName: 'add-circle-outline',
      label: 'Report an observation for a campaign',
      variant: 'ghost',
    },
    actions: [createNavigateAction('/capture')],
  });
  const cards = CAMPAIGNS.map((campaign) => {
    const wrapperId = `${campaign.id}-item`;
    const card = createPressAction({
      type: 'MediaCard',
      id: campaign.id,
      props: {
        title: campaign.title,
        description: campaign.description,
        imageSource: { mediaId: campaign.image },
        imageLabel: campaign.alt,
        imageAspectRatio: 2.2,
        compact: true,
      },
      actions: [
        createSetStateAction('uwmContext.campaignId', literal(campaign.id)),
        createNavigateAction(`/campaigns/${campaign.slug}`),
      ],
      children: [
        createNode('View', `${campaign.id}-meta`, { direction: 'row', align: 'center', gap: 's' }, [
          createNode('Badge', `${campaign.id}-status`, {
            children: campaign.status,
            color: campaign.color,
            variant: 'soft',
          }),
          createNode('Icon', `${campaign.id}-people`, {
            source: { mediaId: 'uwm-icon-participants' },
            size: 16,
          }),
          createNode('View', `${campaign.id}-count-box`, { flex: 1 }, [
            createNode('Text', `${campaign.id}-count`, {
              text: campaign.participants,
              variant: 'bodySmall',
            }),
          ]),
          createNode('Icon', `${campaign.id}-chevron`, {
            source: { mediaId: 'uwm-icon-chevron' },
            size: 18,
          }),
        ]),
      ],
    });
    return {
      node: createNode('View', wrapperId, { flexBasis: 300, flexGrow: 1 }, [card.node]),
      bindings: {
        ...card.bindings,
        ...createBinding(wrapperId, 'View', {
          props: {
            when: createLookup(
              selected,
              [
                ['active', literal(campaign.group === 'active')],
                ['past', literal(campaign.group === 'past')],
              ],
              true,
            ),
          },
        }),
      },
    };
  });
  const details = CAMPAIGNS.map((campaign) => {
    const header = createDetailHeader(campaign.screenId, campaign.title, '/campaigns');
    const report = createPressAction({
      type: 'Button',
      id: `${campaign.screenId}-report`,
      props: { children: 'Report a related observation', variant: 'solid', size: 'l' },
      actions: [createNavigateAction('/capture')],
    });
    const events = createPressAction({
      type: 'Button',
      id:
        campaign.slug === 'cleaner-rivers'
          ? 'campaign-detail-events'
          : `${campaign.screenId}-events`,
      props: { children: 'See community events', variant: 'soft', size: 'l' },
      actions: [createNavigateAction('/events')],
    });
    return {
      screen: createPage(
        { id: campaign.screenId, title: campaign.title, description: 'Demo campaign detail.' },
        [
          header.node,
          createNode('Image', `${campaign.screenId}-image`, {
            source: { mediaId: campaign.image },
            alt: campaign.alt,
            fit: 'cover',
            height: 220,
            radius: 'm',
          }),
          createNode('Text', `${campaign.screenId}-summary`, { text: campaign.description }),
          createNode('DescriptionList', `${campaign.screenId}-facts`, {
            dividers: true,
            items: [
              { id: 'status', label: 'Status', value: campaign.status },
              { id: 'participants', label: 'Participants', value: campaign.participants },
            ],
          }),
          createNode('Text', `${campaign.screenId}-note`, {
            text: 'Participation counts are demo content. Campaign activity does not alter evidence records.',
            variant: 'caption',
            emphasis: 'muted',
          }),
          report.node,
          events.node,
        ],
      ),
      bindings: { ...header.bindings, ...report.bindings, ...events.bindings },
    };
  });
  return {
    screens: {
      campaigns: createPage(
        {
          id: 'campaigns',
          title: 'Campaigns',
          description: 'Civic action tied to documented water monitoring.',
        },
        [
          createHeader('campaigns', 'Campaigns', add.node),
          filter.node,
          createNode(
            'View',
            'campaigns-list',
            { direction: 'row', wrap: 'wrap', gap: 'm' },
            cards.map((card) => card.node),
          ),
        ],
      ),
      ...Object.fromEntries(details.map(({ screen }) => [screen.id, screen])),
    },
    bindings: Object.assign(
      {},
      filter.bindings,
      add.bindings,
      ...cards.map((card) => card.bindings),
      ...details.map((detail) => detail.bindings),
    ),
    routes: CAMPAIGNS.map((campaign) => ({
      name: campaign.id,
      path: `/campaigns/${campaign.slug}`,
      screenId: campaign.screenId,
    })),
  };
}
