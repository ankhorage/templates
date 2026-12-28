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

const EVENTS = [
  {
    slug: 'riverside-clean-up',
    route: 'event-riverside',
    screenId: 'event-detail',
    past: false,
    month: 'APR',
    day: '26',
    title: 'Riverside Clean-Up Day',
    time: 'Mon, Apr 26, 2027 · 9:00 AM',
    place: 'Riverside Park',
    image: 'uwm-event-clean-up',
    summary: 'Volunteers clear litter along the river path. Gloves and bags are provided.',
  },
  {
    slug: 'water-quality-workshop',
    route: 'event-workshop',
    screenId: 'event-workshop',
    past: false,
    month: 'MAY',
    day: '10',
    title: 'Water Quality Workshop',
    time: 'Mon, May 10, 2027 · 10:00 AM',
    place: 'Central Library',
    image: 'uwm-event-workshop',
    summary: 'Learn how field observations, samples and laboratory results differ.',
  },
  {
    slug: 'stormwater-talk',
    route: 'event-stormwater',
    screenId: 'event-stormwater',
    past: false,
    month: 'MAY',
    day: '22',
    title: 'Stormwater Solutions Talk',
    time: 'Sat, May 22, 2027 · 6:00 PM',
    place: 'City Hall',
    image: 'uwm-event-stormwater',
    summary: 'City engineers present ways to reduce runoff into local waterways.',
  },
  {
    slug: 'monitoring-walk',
    route: 'event-walk',
    screenId: 'event-walk',
    past: false,
    month: 'JUN',
    day: '7',
    title: 'Community Monitoring Walk',
    time: 'Mon, Jun 7, 2027 · 9:00 AM',
    place: 'Lakeside Trail',
    image: 'uwm-event-walk',
    summary: 'A guided walk past monitoring sites, recording field observations.',
  },
  {
    slug: 'autumn-canal-clean-up',
    route: 'event-autumn-clean-up',
    screenId: 'event-autumn-clean-up',
    past: true,
    month: 'OCT',
    day: '17',
    title: 'Autumn Canal Clean-Up',
    time: 'Sat, Oct 17, 2026 · 9:00 AM',
    place: 'Canal Lock',
    image: 'uwm-event-walk',
    summary: 'Volunteers cleared leaves and litter around the canal lock.',
  },
  {
    slug: 'sampling-induction',
    route: 'event-induction',
    screenId: 'event-induction',
    past: true,
    month: 'NOV',
    day: '14',
    title: 'Sampling Induction',
    time: 'Sat, Nov 14, 2026 · 10:00 AM',
    place: 'Central Library',
    image: 'uwm-event-workshop',
    summary: 'An introduction to labelling samples and recording their provenance.',
  },
] as const;

/*** Build the filterable events list and a detail screen for every presented event. */
export function createEventsFeature(): {
  readonly screens: ScreenRegistry;
  readonly bindings: ComponentDataBindingRegistry;
  readonly routes: readonly { name: string; path: string; screenId: string }[];
} {
  const segment = readState('events.segment', 'upcoming');
  const filter = createControl({
    type: 'SegmentedControl',
    id: 'events-filters',
    path: 'events.segment',
    initial: 'upcoming',
    props: {
      items: [
        { value: 'upcoming', label: 'Upcoming' },
        { value: 'past', label: 'Past' },
      ],
    },
  });
  const schedule = createPressAction({
    type: 'IconButton',
    id: 'events-schedule-toggle',
    props: {
      iconName: 'calendar-outline',
      label: 'Show or hide the date overview',
      variant: 'ghost',
    },
    actions: [
      createSetStateAction(
        'events.showSchedule',
        createLookup(readState('events.showSchedule', false), [[true, literal(false)]], true),
      ),
    ],
  });
  const viewAll = createPressAction({
    type: 'Button',
    id: 'events-view-all',
    props: { children: 'View All Events', variant: 'solid', size: 'l' },
    actions: [createSetStateAction('events.segment', literal('all'))],
  });
  const rows = EVENTS.map((event) => {
    const id = `events-${event.slug}`;
    const open = createPressAction({
      type: 'Pressable',
      id: event.slug === 'riverside-clean-up' ? 'events-riverside' : `${id}-open`,
      props: { accessibilityLabel: `Open ${event.title}` },
      actions: [
        createSetStateAction('uwmContext.eventId', literal(event.slug)),
        createNavigateAction(`/events/${event.slug}`),
      ],
      children: [
        createNode('View', `${id}-row`, { direction: 'row', gap: 'm', align: 'center', py: 's' }, [
          createNode('Image', `${id}-image`, {
            source: { mediaId: event.image },
            alt: '',
            fit: 'cover',
            width: 64,
            height: 84,
            radius: 's',
          }),
          createNode('View', `${id}-date`, { align: 'center', width: 40 }, [
            createNode('Text', `${id}-month`, { text: event.month, variant: 'caption' }),
            createNode('Heading', `${id}-day`, { text: event.day, level: 3, size: 'h4' }),
          ]),
          createNode('View', `${id}-copy`, { flex: 1, gap: 'xs' }, [
            createNode('Text', `${id}-name`, { text: event.title, weight: 'semiBold' }),
            createNode('Text', `${id}-time`, {
              text: event.time,
              variant: 'caption',
              emphasis: 'muted',
            }),
            createNode('Text', `${id}-place`, {
              text: event.place,
              variant: 'caption',
              emphasis: 'muted',
            }),
          ]),
        ]),
      ],
    });
    return {
      node: createNode('View', id, { when: !event.past, flexBasis: 300, flexGrow: 1 }, [
        open.node,
        createNode('Divider', `${id}-divider`),
      ]),
      bindings: {
        ...open.bindings,
        ...createBinding(id, 'View', {
          props: {
            when: createLookup(
              segment,
              [
                ['upcoming', literal(!event.past)],
                ['past', literal(event.past)],
              ],
              true,
            ),
          },
        }),
      },
    };
  });
  const details = EVENTS.map((event) => {
    const header = createDetailHeader(event.screenId, event.title, '/events');
    const related = createPressAction({
      type: 'Button',
      id: event.slug === 'riverside-clean-up' ? 'event-campaigns' : `${event.screenId}-campaigns`,
      props: { children: 'Explore related campaigns', variant: 'soft', size: 'l' },
      actions: [createNavigateAction('/campaigns')],
    });
    return {
      screen: createPage(
        { id: event.screenId, title: event.title, description: 'Demo event detail.' },
        [
          header.node,
          createNode('Image', `${event.screenId}-image`, {
            source: { mediaId: event.image },
            alt: `Illustrative waterside photograph for ${event.title}`,
            fit: 'cover',
            height: 240,
            radius: 'm',
          }),
          createNode('DescriptionList', `${event.screenId}-facts`, {
            dividers: true,
            items: [
              { id: 'when', label: 'When', value: event.time },
              { id: 'where', label: 'Where', value: event.place },
              { id: 'status', label: 'Status', value: event.past ? 'Past' : 'Upcoming' },
            ],
          }),
          createNode('Text', `${event.screenId}-summary`, { text: event.summary }),
          createNode('Text', `${event.screenId}-note`, {
            text: 'Illustrative demo event. No registration is offered or sent.',
            variant: 'caption',
            emphasis: 'muted',
          }),
          related.node,
        ],
      ),
      bindings: { ...header.bindings, ...related.bindings },
    };
  });
  return {
    screens: {
      events: createPage(
        { id: 'events', title: 'Events', description: 'Community events in this demo dataset.' },
        [
          createHeader('events', 'Events', schedule.node),
          filter.node,
          createNode('View', 'events-schedule', { when: false }, [
            createNode('DescriptionList', 'events-schedule-list', {
              dividers: true,
              items: EVENTS.filter((event) => !event.past).map((event) => ({
                id: event.slug,
                label: `${event.month} ${event.day}`,
                value: event.title,
              })),
            }),
          ]),
          createNode(
            'View',
            'events-list',
            // A wrapping row, so filtered-out entries leave no empty grid cells behind.
            { direction: 'row', wrap: 'wrap', columnGap: 'l' },
            rows.map((row) => row.node),
          ),
          viewAll.node,
          createNode('Text', 'events-note', {
            text: 'Illustrative demo schedule. No live registration.',
            variant: 'caption',
            emphasis: 'muted',
          }),
        ],
      ),
      ...Object.fromEntries(details.map(({ screen }) => [screen.id, screen])),
    },
    bindings: Object.assign(
      {},
      filter.bindings,
      schedule.bindings,
      viewAll.bindings,
      createBinding('events-schedule', 'View', {
        props: { when: readState('events.showSchedule', false) },
      }),
      ...rows.map((row) => row.bindings),
      ...details.map((detail) => detail.bindings),
    ),
    routes: EVENTS.map((event) => ({
      name: event.route,
      path: `/events/${event.slug}`,
      screenId: event.screenId,
    })),
  };
}
