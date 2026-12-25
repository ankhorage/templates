import type {
  AppManifest,
  BindingArrayFilterRule,
  BindingExpression,
  ComponentDataBindingRegistry,
  EventBinding,
  UiNode,
  UiNodeRepeatSpec,
} from '@ankhorage/contracts';

import { BASE_INFRA } from '../../../../internal/defaults.js';
import { createHeadingNode } from '../../../../internal/createHeadingNode.js';
import { createTextNode } from '../../../../internal/createTextNode.js';
import { createPrimaryActionNode } from '../../../../internal/createPrimaryActionNode.js';
import { createNavigateBinding } from '../../../../internal/createNavigateBinding.js';
import { createValidatedManifest } from '../../../../internal/createValidatedManifest.js';
import { createTabbedStackNavigator } from '../../../../internal/createTabbedStackNavigator.js';

/*** Return the complete portable Reeda reading application manifest. */
export default function createAppManifest(): AppManifest {
  return createValidatedManifest(manifest);
}

/*** Render the canonical public-domain sample-book cover through bundled media. */
function jungleBookCover(id: string, alt: string): UiNode {
  return {
    id,
    type: 'Image',
    props: { source: { mediaId: 'the-jungle-book-cover' }, alt, fit: 'cover', aspectRatio: 2 / 3 },
  };
}

/*** Read one Reeda preference from app state while keeping the authored default before interaction. */
function preference(path: string, fallback: boolean | string): BindingExpression {
  return {
    kind: 'fallback',
    value: { capability: 'state.reeda', path },
    fallback: { kind: 'literal', value: fallback },
  };
}

/*** Persist one released component event payload field under the Reeda state namespace. */
function setPreference(
  path: string,
  eventType: `${string}.${string}`,
  payloadPath: string,
): EventBinding {
  return {
    target: {
      capability: 'state.set',
      input: {
        path: { kind: 'literal', value: `reeda.${path}` },
        value: { capability: eventType, path: `payload.${payloadPath}` },
      },
    },
  };
}

/*** Bind one released control to a Reeda preference through its owner-defined event. */
function controlBinding(
  componentId: string,
  componentType: string,
  prop: 'value' | 'checked' | undefined,
  path: string,
  fallback: boolean | string,
  eventType: `${string}.${string}`,
  payloadPath: string,
): ComponentDataBindingRegistry[string] {
  const event = eventType.slice(eventType.indexOf('.') + 1);
  return {
    componentId,
    componentType,
    ...(prop === undefined ? {} : { props: { [prop]: { value: preference(path, fallback) } } }),
    events: { [event]: [setPreference(path, eventType, payloadPath)] },
  };
}

/*** One sample-catalogue record; only the fields that search and filters compare. */
const catalogue = [{ id: 'the-jungle-book', genre: 'fiction', status: 'reading' }];

/*** Terms a reader can type to find each catalogue record: its title, author, and genre. */
const searchTerms: Readonly<Record<string, readonly string[]>> = {
  'the-jungle-book': ['the jungle book', 'rudyard kipling', 'fiction'],
};

/*** List every non-empty contiguous substring of a term so equality lookups match partial queries. */
function substrings(term: string): readonly string[] {
  return Array.from({ length: term.length }, (_, start) =>
    Array.from({ length: term.length - start }, (_unused, size) =>
      term.slice(start, start + size + 1),
    ),
  ).flat();
}

/*** Normalise one stored query so matching ignores surrounding whitespace and letter case. */
function normalisedQuery(path: string): BindingExpression {
  return { kind: 'transform', value: preference(path, ''), transforms: ['trim', 'lowercase'] };
}

/*** Match catalogue ids whose title, author, or genre contains the stored query; blank queries match all. */
function queryRule(path: string): BindingArrayFilterRule {
  const cases = Object.entries(searchTerms).flatMap(([id, terms]) =>
    [...new Set(terms.flatMap(substrings))].map((key) => ({
      key,
      value: { kind: 'literal', value: id } as const,
    })),
  );
  return {
    path: 'id',
    value: {
      kind: 'lookup',
      source: normalisedQuery(path),
      cases,
      fallback: { kind: 'literal', value: '' },
    },
    when: {
      source: normalisedQuery(path),
      operator: 'neq',
      value: { kind: 'literal', value: '' },
    },
  };
}

/*** Match one catalogue field against the stored chip selection unless the neutral choice is active. */
function choiceRule(field: string, path: string, neutral: string): BindingArrayFilterRule {
  return {
    path: field,
    value: preference(path, neutral),
    when: {
      source: preference(path, neutral),
      operator: 'neq',
      value: { kind: 'literal', value: neutral },
    },
  };
}

/*** Resolve the sample catalogue through the supplied released equality filter rules. */
function catalogueSource(rules: readonly BindingArrayFilterRule[]): BindingExpression {
  return { kind: 'filter', source: { kind: 'literal', value: catalogue }, rules };
}

/*** Render a repeated template once per matching catalogue record, or an explicit empty message. */
function catalogueRepeat(id: string, rules: readonly BindingArrayFilterRule[]): UiNodeRepeatSpec {
  return {
    source: catalogueSource(rules),
    itemAlias: 'book',
    empty: [createTextNode(`${id}-empty`, 'No books match your search or filter.')],
  };
}

/*** Wrap one catalogue-backed card so Runtime repeats it only for matching records. */
function catalogueList(
  id: string,
  label: string,
  rules: readonly BindingArrayFilterRule[],
  template: UiNode,
): UiNode {
  return {
    id,
    type: 'List',
    props: { accessibilityLabel: label },
    repeat: catalogueRepeat(id, rules),
    children: [template],
  };
}

const homeRules = [queryRule('home.query')];
const discoverRules = [
  queryRule('discover.query'),
  choiceRule('genre', 'discover.filter', 'for-you'),
];
const libraryRules = [choiceRule('status', 'library.filter', 'all')];

const bindings: ComponentDataBindingRegistry = {
  'home-search': controlBinding(
    'home-search',
    'SearchInput',
    'value',
    'home.query',
    '',
    'searchInput.valueChange',
    'value',
  ),
  'discover-search': controlBinding(
    'discover-search',
    'SearchInput',
    'value',
    'discover.query',
    '',
    'searchInput.valueChange',
    'value',
  ),
  'library-filter': controlBinding(
    'library-filter',
    'ChipGroup',
    undefined,
    'library.filter',
    'all',
    'chipGroup.valueChange',
    'value',
  ),
  'discover-filters': controlBinding(
    'discover-filters',
    'ChipGroup',
    undefined,
    'discover.filter',
    'for-you',
    'chipGroup.valueChange',
    'value',
  ),
  'home-featured-book': createNavigateBinding('home-featured-book', 'Card', '/book-details'),
  'home-read-sample': createNavigateBinding('home-read-sample', 'Button', '/reader'),
  'library-continue': createNavigateBinding('library-continue', 'Button', '/reader'),
  'library-jungle-book': createNavigateBinding(
    'library-jungle-book',
    'MediaExplorer',
    '/book-details',
    'activate',
  ),
  'home-jungle-book': createNavigateBinding('home-jungle-book', 'MediaCard', '/book-details'),
  'discover-featured-book': createNavigateBinding(
    'discover-featured-book',
    'Button',
    '/book-details',
  ),
  'discover-jungle-book': createNavigateBinding(
    'discover-jungle-book',
    'MediaCard',
    '/book-details',
  ),
  'profile-settings': createNavigateBinding('profile-settings', 'IconButton', '/settings'),
  'book-continue': createNavigateBinding('book-continue', 'Button', '/reader'),
  'book-back': createNavigateBinding('book-back', 'IconButton', '/'),
  'settings-back': createNavigateBinding('settings-back', 'IconButton', '/profile'),
};

const manifest = {
  metadata: {
    name: 'Reeda',
    slug: 'reader',
    version: '1.0.0',
    category: 'books_reading',
    themeId: 'reeda',
  },
  themes: {
    reeda: {
      id: 'reeda',
      name: 'Reeda',
      light: { primaryColor: '#8B4513', harmony: 'analogous' },
      dark: { primaryColor: '#8B4513', harmony: 'analogous' },
      tokens: {
        spacing: { none: 0, xs: 4, s: 8, m: 16, l: 24, xl: 32, xxl: 48 },
        radii: { none: 0, s: 8, m: 12, l: 20, full: 9999 },
      },
    },
  },
  activeThemeId: 'reeda',
  activeThemeMode: 'light',
  settings: { localization: { defaultLocale: 'en', locales: ['en'] } },
  infra: structuredClone(BASE_INFRA),
  navigator: createTabbedStackNavigator(
    [
      {
        name: 'home',
        path: '/',
        label: 'Home',
        screenId: 'home',
        icon: { source: { mediaId: 'nav-home' } },
      },
      {
        name: 'library',
        path: '/library',
        label: 'Library',
        screenId: 'library',
        icon: { source: { mediaId: 'nav-library' } },
      },
      {
        name: 'discover',
        path: '/discover',
        label: 'Discover',
        screenId: 'discover',
        icon: { source: { mediaId: 'nav-discover' } },
      },
      {
        name: 'profile',
        path: '/profile',
        label: 'Profile',
        screenId: 'profile',
        icon: { source: { mediaId: 'nav-profile' } },
      },
    ],
    [
      { name: 'book-details', screenId: 'book-details' },
      { name: 'reader', screenId: 'reader' },
      { name: 'settings', screenId: 'settings' },
    ],
  ),
  screens: {
    home: {
      id: 'home',
      name: 'Home',
      title: 'Good morning, Maya',
      description: 'Featured reading and recommendations.',
      root: {
        id: 'home-root',
        type: 'Screen',
        props: { width: 'default', scroll: true },
        children: [
          createHeadingNode('home-title', 'Good morning, Maya', 1),
          {
            id: 'home-search',
            type: 'SearchInput',
            props: { placeholder: 'Search books, authors' },
          },
          catalogueList('home-featured-list', 'Featured book', homeRules, {
            id: 'home-featured-actions',
            type: 'View',
            props: { gap: 'm' },
            children: [
              {
                id: 'home-featured-book',
                type: 'Card',
                props: { title: 'The Jungle Book' },
                children: [
                  jungleBookCover('home-featured-cover', 'The Jungle Book cover'),
                  createTextNode('home-featured-author', 'Rudyard Kipling', 'lead'),
                ],
              },
              createPrimaryActionNode('home-read-sample', 'Read a sample'),
            ],
          }),
          createHeadingNode('home-made-for-you', 'Made for you'),
          {
            id: 'home-recommendations',
            type: 'ContentRail',
            props: {
              itemSize: 'regular',
              accessibilityLabel: 'Recommended books',
            },
            repeat: catalogueRepeat('home-recommendations', homeRules),
            children: [
              {
                id: 'home-jungle-book',
                type: 'MediaCard',
                props: {
                  title: 'The Jungle Book',
                  description: 'Rudyard Kipling · Public domain',
                  imageSource: { mediaId: 'the-jungle-book-cover' },
                  imageLabel: 'The Jungle Book cover',
                },
              },
            ],
          },
          createHeadingNode('home-trending', 'Trending now'),
          createTextNode('home-trending-copy', 'The Paper Birds · 4.6    Echoes of Home · 4.5'),
        ],
      },
    },
    library: {
      id: 'library',
      name: 'Library',
      title: 'My Library',
      description: 'Progress, filters, and the owned reading collection.',
      root: {
        id: 'library-root',
        type: 'Screen',
        props: { width: 'default', scroll: true },
        children: [
          createHeadingNode('library-title', 'My Library', 1),
          {
            id: 'library-progress',
            type: 'ProgressRing',
            props: { value: 68, max: 100, label: '68% of your library read' },
          },
          createTextNode('library-metrics', '24 owned · 16 finished · 2 in progress'),
          createHeadingNode('library-continue-title', 'Continue reading'),
          {
            id: 'library-continue-card',
            type: 'Card',
            props: { title: 'The Jungle Book' },
            children: [
              jungleBookCover('library-continue-cover', 'The Jungle Book cover'),
              createTextNode(
                'library-continue-progress',
                'Reading progress is tracked by the reader',
              ),
              createPrimaryActionNode('library-continue', 'Continue'),
            ],
          },
          createHeadingNode('library-all-books', 'All books'),
          {
            id: 'library-filter',
            type: 'ChipGroup',
            props: {
              items: [
                { value: 'all', label: 'All' },
                { value: 'reading', label: 'Reading' },
                { value: 'finished', label: 'Finished' },
                { value: 'unread', label: 'Unread' },
              ],
            },
          },
          catalogueList('library-books', 'All books', libraryRules, {
            id: 'library-jungle-book',
            type: 'MediaExplorer',
            props: {
              selectionMode: 'single',
              tileSize: 148,
              items: [
                {
                  id: 'the-jungle-book',
                  kind: 'image',
                  name: 'The Jungle Book',
                  thumbnailUri: { mediaId: 'the-jungle-book-cover' },
                },
              ],
            },
          }),
        ],
      },
    },
    discover: {
      id: 'discover',
      name: 'Discover',
      title: 'Discover',
      description: 'Search, filters, releases, and reading moods.',
      root: {
        id: 'discover-root',
        type: 'Screen',
        props: { width: 'default', scroll: true },
        children: [
          createHeadingNode('discover-title', 'Discover', 1),
          createTextNode('discover-lead', 'Find your next unforgettable book', 'lead'),
          {
            id: 'discover-search',
            type: 'SearchInput',
            props: { placeholder: 'Title, author, genre' },
          },
          {
            id: 'discover-filters',
            type: 'ChipGroup',
            props: {
              items: [
                { value: 'for-you', label: 'For you' },
                { value: 'fiction', label: 'Fiction' },
                { value: 'mystery', label: 'Mystery' },
                { value: 'fantasy', label: 'Fantasy' },
                { value: 'history', label: 'History' },
              ],
            },
          },
          catalogueList('discover-release-list', 'New release', discoverRules, {
            id: 'discover-release',
            type: 'Card',
            props: { title: 'The Jungle Book' },
            children: [
              jungleBookCover('discover-release-cover', 'The Jungle Book cover'),
              createTextNode('discover-release-author', 'Rudyard Kipling · Public domain'),
              createPrimaryActionNode('discover-featured-book', 'View book'),
            ],
          }),
          createHeadingNode('discover-because', 'A reading classic'),
          {
            id: 'discover-recommendations',
            type: 'ContentRail',
            props: {
              itemSize: 'regular',
              accessibilityLabel: 'Featured reading',
            },
            repeat: catalogueRepeat('discover-recommendations', discoverRules),
            children: [
              {
                id: 'discover-jungle-book',
                type: 'MediaCard',
                props: {
                  title: 'The Jungle Book',
                  description: 'Read the public-domain EPUB',
                  imageSource: { mediaId: 'the-jungle-book-cover' },
                  imageLabel: 'The Jungle Book cover',
                },
              },
            ],
          },
          createHeadingNode('discover-moods', 'Browse by mood'),
          createTextNode('discover-moods-copy', 'Immersive · Hopeful · Wild · Thoughtful'),
        ],
      },
    },
    profile: {
      id: 'profile',
      name: 'Profile',
      title: 'Profile',
      description: 'Reading goal, taste, achievements, and settings.',
      root: {
        id: 'profile-root',
        type: 'Screen',
        props: { width: 'default', scroll: true },
        children: [
          {
            id: 'profile-settings',
            type: 'IconButton',
            props: { iconName: 'settings-outline', label: 'Open settings', variant: 'ghost' },
          },
          createHeadingNode('profile-title', 'Maya Chen', 1),
          createTextNode('profile-handle', '@mayareads · Reeda member since 2023', 'lead'),
          {
            id: 'profile-goal',
            type: 'ProgressRing',
            props: { value: 16, max: 24, label: '2026 Reading Goal · 8 books to go' },
          },
          createTextNode('profile-metrics', '47 day streak · 1,284 pages · 31 highlights'),
          createHeadingNode('profile-taste', 'Your reading taste'),
          createTextNode(
            'profile-taste-chips',
            'Literary fiction · Nature writing · Fantasy · History',
          ),
          createHeadingNode('profile-achievements', 'Recent achievements'),
          createTextNode(
            'profile-achievement-copy',
            'Night Reader · Book Voyager · Thoughtful Notes',
          ),
        ],
      },
    },
    'book-details': {
      id: 'book-details',
      name: 'Book details',
      title: 'The Jungle Book',
      description: 'Book overview, reviews, details, and entry to reading.',
      root: {
        id: 'book-details-root',
        type: 'Screen',
        props: { width: 'default', scroll: true },
        children: [
          {
            id: 'book-back',
            type: 'IconButton',
            props: { iconName: 'chevron-back', label: 'Back', variant: 'ghost' },
          },
          createHeadingNode('book-title', 'The Jungle Book', 1),
          {
            id: 'book-cover',
            type: 'Card',
            props: { title: 'The Jungle Book' },
            children: [
              jungleBookCover('book-cover-image', 'The Jungle Book cover'),
              createTextNode('book-author', 'Rudyard Kipling', 'lead'),
              createTextNode(
                'book-facts',
                '1894 · Public domain · EPUB edition from Project Gutenberg',
              ),
              createPrimaryActionNode('book-continue', 'Continue reading'),
            ],
          },
          {
            id: 'book-tabs',
            type: 'Tabs',
            props: {
              defaultValue: 'overview',
            },
            children: [
              {
                id: 'book-tab-list',
                type: 'TabList',
                props: {},
                children: [
                  {
                    id: 'book-tab-overview',
                    type: 'Tab',
                    props: { value: 'overview', label: 'Overview' },
                  },
                  {
                    id: 'book-tab-reviews',
                    type: 'Tab',
                    props: { value: 'reviews', label: 'Reviews' },
                  },
                  {
                    id: 'book-tab-details',
                    type: 'Tab',
                    props: { value: 'details', label: 'Details' },
                  },
                ],
              },
              {
                id: 'book-panel-overview',
                type: 'TabPanel',
                props: { value: 'overview' },
                children: [
                  createHeadingNode('book-about', 'About this book'),
                  createTextNode(
                    'book-synopsis',
                    'Mowgli grows up among the wolves of the Indian jungle and learns its laws from Baloo and Bagheera.',
                  ),
                ],
              },
              {
                id: 'book-panel-reviews',
                type: 'TabPanel',
                props: { value: 'reviews' },
                children: [
                  createTextNode(
                    'book-review-copy',
                    'Reader reviews are unavailable in this portable sample.',
                  ),
                ],
              },
              {
                id: 'book-panel-details',
                type: 'TabPanel',
                props: { value: 'details' },
                children: [
                  createTextNode(
                    'book-details-copy',
                    'Project Gutenberg ebook #236 · English · EPUB 3',
                  ),
                ],
              },
            ],
          },
        ],
      },
    },
    reader: {
      id: 'reader',
      name: 'Reader',
      title: 'The Jungle Book',
      description: 'Released ZORA Reader loading the public-domain Project Gutenberg EPUB.',
      requires: { capabilities: { ebookReader: true } },
      root: {
        id: 'reader-root',
        type: 'Screen',
        props: { width: 'wide', scroll: false },
        children: [
          {
            id: 'reader-contents',
            type: 'Reader',
            props: {
              source: { mediaId: 'the-jungle-book-epub' },
              format: 'epub',
              title: 'The Jungle Book',
              subtitle: 'Rudyard Kipling',
              showChrome: true,
              readerColorScheme: 'sepia',
              fontScale: 1,
              lineHeight: 'relaxed',
            },
          },
        ],
      },
    },
    settings: {
      id: 'settings',
      name: 'Settings',
      title: 'Settings',
      description: 'Portable reading, download, notification, and account preferences.',
      root: {
        id: 'settings-root',
        type: 'Screen',
        props: { width: 'narrow', scroll: true },
        children: [
          {
            id: 'settings-back',
            type: 'IconButton',
            props: { iconName: 'chevron-back', label: 'Back to profile', variant: 'ghost' },
          },
          createHeadingNode('settings-title', 'Settings', 1),
          createHeadingNode('settings-reading', 'Reading'),
          {
            id: 'settings-awake',
            type: 'Switch',
            props: { children: 'Keep screen awake', checked: true, disabled: true },
          },
          {
            id: 'settings-progress',
            type: 'RadioGroup',
            props: {
              defaultValue: 'pages-percent',
              disabled: true,
              options: [
                { value: 'pages-percent', label: 'Pages & percent' },
                { value: 'percent', label: 'Percent only' },
              ],
            },
          },
          createHeadingNode('settings-downloads', 'Downloads'),
          {
            id: 'settings-download',
            type: 'Switch',
            props: { children: 'Auto-download purchases', checked: true, disabled: true },
          },
          createHeadingNode('settings-notifications', 'Notifications'),
          {
            id: 'settings-reminders',
            type: 'Switch',
            props: { children: 'Reading reminders', checked: true, disabled: true },
          },
          {
            id: 'settings-releases',
            type: 'Switch',
            props: {
              children: 'New releases from followed authors',
              checked: false,
              disabled: true,
            },
          },
          createHeadingNode('settings-privacy', 'Privacy & account'),
          createTextNode(
            'settings-privacy-copy',
            'Privacy controls · Payment methods · Restore purchases',
          ),
          {
            id: 'settings-delete',
            type: 'Button',
            props: {
              children: 'Delete account',
              variant: 'outline',
              color: 'danger',
              size: 'l',
              disabled: true,
            },
          },
        ],
      },
    },
  },
  dataBindings: bindings,
  media: {
    assets: {
      'the-jungle-book-cover': {
        id: 'the-jungle-book-cover',
        name: 'The Jungle Book cover',
        kind: 'image',
        contentType: 'image/png',
        source: { kind: 'bundled', path: 'assets/images/the-jungle-book.png' },
        metadata: { width: 1024, height: 1536 },
      },
      'the-jungle-book-epub': {
        id: 'the-jungle-book-epub',
        name: 'The Jungle Book EPUB from Project Gutenberg',
        kind: 'file',
        contentType: 'application/epub+zip',
        source: { kind: 'url', url: 'https://www.gutenberg.org/ebooks/236.epub3.images' },
      },
      'nav-home': {
        id: 'nav-home',
        name: 'Home navigation icon',
        kind: 'image',
        contentType: 'image/svg+xml',
        source: { kind: 'bundled', path: 'assets/images/svg/home.svg' },
      },
      'nav-library': {
        id: 'nav-library',
        name: 'Library navigation icon',
        kind: 'image',
        contentType: 'image/svg+xml',
        source: { kind: 'bundled', path: 'assets/images/svg/library.svg' },
      },
      'nav-discover': {
        id: 'nav-discover',
        name: 'Discover navigation icon',
        kind: 'image',
        contentType: 'image/svg+xml',
        source: { kind: 'bundled', path: 'assets/images/svg/discover.svg' },
      },
      'nav-profile': {
        id: 'nav-profile',
        name: 'Profile navigation icon',
        kind: 'image',
        contentType: 'image/svg+xml',
        source: { kind: 'bundled', path: 'assets/images/svg/profile.svg' },
      },
    },
  },
} satisfies AppManifest;
