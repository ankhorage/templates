import type {
  BindingExpression,
  BindingValue,
  ComponentDataBinding,
  ComponentDataBindingRegistry,
  EventBinding,
  ScreenSpec,
  UiNode,
} from '@ankhorage/contracts';

import { createHeadingNode } from '../../../../internal/createHeadingNode.js';
import { createTextNode } from '../../../../internal/createTextNode.js';

import createAcquisitionSearchEvents from './createAcquisitionSearchEvents.js';
import createAcquisitionSignOutBinding from './createAcquisitionSignOutBinding.js';
import createAcquisitionSignOutNode from './createAcquisitionSignOutNode.js';

/** Result slot that retains the published Zefix legal-form list for the screen session. */
const LEGAL_FORMS_RESULT = 'acquisition.zefix.legalForms';

/** The one result slot that retains the merged company search. */
const SEARCH_RESULT = 'acquisition.search';

/** Canton codes and the Federal Statistical Office numbers that LINDAS identifies them by. */
const CANTONS = [
  'ZH',
  'BE',
  'LU',
  'UR',
  'SZ',
  'OW',
  'NW',
  'GL',
  'ZG',
  'FR',
  'SO',
  'BS',
  'BL',
  'SH',
  'AR',
  'AI',
  'SG',
  'GR',
  'AG',
  'TG',
  'TI',
  'VD',
  'VS',
  'NE',
  'GE',
  'JU',
].map((code, index) => ({ code, fsoNumber: index + 1 }));

/*** Create a literal binding expression. */
function literal(value: BindingValue): BindingExpression {
  return { kind: 'literal', value };
}

/*** Read one Runtime session value below the Acquisition namespace. */
function session(path: string): BindingExpression {
  return { capability: 'state.acquisition', path };
}

/*** Read one session value, using a literal when it is unset. */
function sessionOr(path: string, fallback: string): BindingExpression {
  return { kind: 'fallback', value: session(path), fallback: literal(fallback) };
}

/*** Read one part of the retained search result. */
function searchResult(path: string): BindingExpression {
  return { capability: 'runtime.search', result: SEARCH_RESULT, path };
}

/*** Create a session-state write event binding. */
function setState(
  path: string,
  value: BindingExpression,
  when?: EventBinding['when'],
): EventBinding {
  return {
    target: { capability: 'state.set', input: { path: literal(`acquisition.${path}`), value } },
    ...(when === undefined ? {} : { when }),
  };
}

/*** Create a session-state delete event binding. */
function deleteState(path: string, when?: EventBinding['when']): EventBinding {
  return {
    target: { capability: 'state.delete', input: { path: literal(`acquisition.${path}`) } },
    ...(when === undefined ? {} : { when }),
  };
}

/*** Keep only rows with a UID; a UID lookup additionally honors canton and status of the Zefix record. */
function searchRows(): BindingExpression {
  const zefixAnswered: BindingExpression = {
    kind: 'transform',
    value: {
      kind: 'filter',
      source: searchResult('providers'),
      rules: [
        { path: 'provider', value: literal('Zefix') },
        { path: 'status', value: literal('success') },
      ],
    },
    transforms: ['length'],
  };
  // Without a Zefix answer only LINDAS rows exist, which carry no canton or status to compare.
  const uidLookup = (value: BindingExpression, unrestricted: string): BindingExpression => ({
    kind: 'lookup',
    source: zefixAnswered,
    cases: [
      {
        key: 1,
        value: {
          kind: 'lookup',
          source: searchResult('ruleId'),
          cases: [{ key: 'uid', value }],
          fallback: literal(unrestricted),
        },
      },
    ],
    fallback: literal(unrestricted),
  });
  const canton = uidLookup(sessionOr('filters.canton', ''), '');
  const status = uidLookup(sessionOr('filters.status', 'active'), 'all');

  return {
    kind: 'fallback',
    value: {
      kind: 'filter',
      source: searchResult('items'),
      rules: [
        {
          path: 'value.canton',
          value: canton,
          when: { source: canton, operator: 'neq', value: literal('') },
        },
        {
          path: 'value.status',
          value: literal('ACTIVE'),
          when: { source: status, operator: 'eq', value: literal('active') },
        },
      ],
      existence: [{ path: 'value.uid', operator: 'exists' }],
    },
    fallback: literal([]),
  };
}

/*** Show one notice only while the named provider reports the named state. */
function providerNotice(provider: string, status: string, message: string): BindingExpression {
  return {
    kind: 'lookup',
    source: {
      kind: 'transform',
      value: {
        kind: 'filter',
        source: searchResult('providers'),
        rules: [
          { path: 'provider', value: literal(provider) },
          { path: 'status', value: literal(status) },
        ],
      },
      transforms: ['length'],
    },
    cases: [{ key: 1, value: literal(message) }],
    fallback: literal(''),
  };
}

/*** Bind a text node to one expression. */
function textBinding(componentId: string, value: BindingExpression): ComponentDataBinding {
  return { componentId, componentType: 'Text', props: { text: { value } } };
}

/*** Resolve whether the repeated company is the one named by the detail route. */
function isRoutedCompany(): BindingExpression {
  return {
    kind: 'lookup',
    source: {
      kind: 'transform',
      value: {
        kind: 'filter',
        source: { kind: 'array', items: [{ capability: 'context.match' }] },
        rules: [
          { path: 'value.uid', value: { capability: 'navigator.route', path: 'params.uid' } },
        ],
      },
      transforms: ['length'],
    },
    cases: [{ key: 1, value: literal('primary') }],
    fallback: literal('border'),
  };
}

/*** Build one virtualized result row that opens the company route. */
function resultRow(): UiNode {
  return {
    id: 'search-result-row',
    type: 'View',
    props: { p: 's', borderWidth: 2, borderColor: 'border' },
    children: [
      {
        id: 'search-result-open',
        type: 'Pressable',
        props: { accessibilityLabel: 'Open company' },
        children: [
          {
            id: 'search-result-text',
            type: 'View',
            props: { gap: 'xxs' },
            children: [
              { id: 'search-result-name', type: 'Text', props: { text: '', weight: 'bold' } },
              createTextNode('search-result-uid', '', 'bodySmall'),
              createTextNode('search-result-seat', '', 'bodySmall'),
              createTextNode('search-result-sources', '', 'bodySmall'),
            ],
          },
        ],
      },
    ],
  };
}

/*** Build the filter surface: one icon that opens a sheet on compact and a popover on wide screens. */
function filterSurface(): UiNode {
  return {
    id: 'company-filters',
    type: 'Popover',
    props: {
      triggerLabel: 'Filters',
      triggerIcon: { name: 'filter-outline', provider: 'Ionicons' },
      presentation: 'responsive',
    },
    children: [
      {
        id: 'company-filter-fields',
        type: 'View',
        props: { gap: 's', p: 's', accessibilityLabel: 'Company filters' },
        children: [
          {
            id: 'filter-canton',
            type: 'Select',
            props: {
              label: 'Canton',
              placeholder: 'All cantons',
              searchable: true,
              clearable: true,
              options: CANTONS.map(({ code }) => ({ value: code, label: code })),
            },
          },
          {
            id: 'filter-legal-form',
            type: 'Select',
            props: {
              label: 'Legal form',
              placeholder: 'All legal forms',
              searchable: true,
              clearable: true,
              options: [],
            },
          },
          {
            id: 'filter-status',
            type: 'Select',
            props: {
              label: 'Status',
              options: [
                { value: 'active', label: 'Active' },
                { value: 'all', label: 'All statuses' },
              ],
            },
          },
          {
            id: 'filter-municipality',
            type: 'TextInput',
            props: {
              placeholder: 'Municipality FSO ID (optional)',
              accessibilityLabel: 'Municipality FSO ID',
              value: '',
              clearable: true,
            },
          },
          {
            id: 'filter-browse-location',
            type: 'Button',
            props: { children: 'Browse by location', variant: 'outline' },
          },
        ],
      },
    ],
  };
}

/*** Create the Companies master screen: AppBar search and filters above one virtualized result list. */
function createScreen(): ScreenSpec {
  return {
    id: 'acquisition',
    name: 'Companies',
    title: 'Acquisition',
    description: 'Search companies in Zefix and LINDAS by name, UID or location.',
    dataLoaders: [{ capability: 'api.zefix.legal-form.list', result: LEGAL_FORMS_RESULT }],
    root: {
      id: 'acquisition-root',
      type: 'Screen',
      props: { width: 'wide', scroll: false },
      children: [
        {
          id: 'acquisition-app-bar',
          type: 'AppBar',
          slots: {
            branding: [createHeadingNode('acquisition-app-bar-brand', 'Acquisition', 2)],
            search: [
              {
                id: 'company-search',
                type: 'SearchInput',
                props: { value: '', placeholder: 'Company name or UID', clearable: true },
              },
            ],
            actions: [filterSurface(), createAcquisitionSignOutNode('acquisition-sign-out')],
          },
        },
        {
          id: 'search-content',
          type: 'View',
          props: { flex: 1, minHeight: 0, p: 'm', gap: 's' },
          children: [
            createTextNode('search-count', '0 companies', 'bodySmall'),
            createTextNode('search-status', '', 'bodySmall'),
            createTextNode('search-zefix-notice', '', 'bodySmall'),
            createTextNode('search-lindas-notice', '', 'bodySmall'),
            {
              id: 'search-results',
              type: 'FlatList',
              props: { onEndReachedThreshold: 0.5 },
              repeat: { source: searchRows(), itemAlias: 'match', keyPath: 'identity' },
              children: [resultRow()],
            },
          ],
        },
      ],
    },
  };
}

/*** Bind the AppBar search: typing only keeps a draft, and submit or clear commits it. */
function createSearchInputBinding(): ComponentDataBinding {
  return {
    componentId: 'company-search',
    componentType: 'SearchInput',
    props: { value: { value: sessionOr('search.draft', '') } },
    events: {
      valueChange: [
        setState('search.draft', { capability: 'searchInput.valueChange', path: 'payload.value' }),
      ],
      submit: [
        setState('search.query', {
          capability: 'searchInput.submit',
          path: 'payload.value',
        }),
        ...createAcquisitionSearchEvents('query'),
      ],
      clear: [
        deleteState('search.draft'),
        deleteState('search.query'),
        ...createAcquisitionSearchEvents('reset'),
      ],
    },
  };
}

/*** Bind the canton, legal-form, status and municipality filters and the location browse action. */
function createFilterBindings(): ComponentDataBindingRegistry {
  const selected: BindingExpression = { capability: 'select.valueChange', path: 'payload.value' };
  const identified: EventBinding['when'] = { source: selected, operator: 'exists' };
  const rerun = createAcquisitionSearchEvents('query');
  // The "All cantons" value is blank and must leave no canton state, so that providers omit it.
  const cantonSelected: EventBinding['when'] = {
    source: selected,
    operator: 'neq',
    value: literal(''),
  };
  const allCantons: EventBinding['when'] = { source: selected, operator: 'eq', value: literal('') };
  const municipality: BindingExpression = {
    capability: 'textInput.changeText',
    path: 'payload.value',
  };

  return {
    'filter-canton': {
      componentId: 'filter-canton',
      componentType: 'Select',
      props: { value: { value: sessionOr('filters.canton', '') } },
      events: {
        valueChange: [
          setState('filters.canton', selected, cantonSelected),
          setState(
            'filters.cantonId',
            {
              kind: 'lookup',
              source: selected,
              cases: CANTONS.map(({ code, fsoNumber }) => ({
                key: code,
                value: literal(fsoNumber),
              })),
              fallback: literal(0),
            },
            cantonSelected,
          ),
          deleteState('filters.canton', allCantons),
          deleteState('filters.cantonId', allCantons),
          deleteState('filters.municipalityId'),
          ...rerun,
        ],
        clear: [
          deleteState('filters.canton'),
          deleteState('filters.cantonId'),
          deleteState('filters.municipalityId'),
          ...rerun,
        ],
      },
    },
    'filter-legal-form': {
      componentId: 'filter-legal-form',
      componentType: 'Select',
      props: {
        options: {
          value: {
            kind: 'filter',
            source: {
              kind: 'project',
              source: {
                kind: 'filter',
                source: { capability: 'api.zefix.legal-form.list', result: LEGAL_FORMS_RESULT },
                rules: [],
                existence: [{ path: 'uid', operator: 'exists' }],
              },
              fields: { value: 'uid', label: 'name.en' },
              fallbacks: { label: ['name.de', 'name.fr', 'name.it'] },
            },
            rules: [],
            existence: [
              { path: 'value', operator: 'exists' },
              { path: 'label', operator: 'exists' },
            ],
          },
          loading: { state: 'loading', value: literal([]) },
          empty: { state: 'empty', value: literal([]) },
          error: { state: 'error', value: literal([]) },
        },
        value: { value: sessionOr('filters.legalForm', '') },
      },
      events: {
        // An option without a provider UID has no identity and must not become a filter.
        valueChange: [setState('filters.legalForm', selected, identified), ...rerun],
        clear: [deleteState('filters.legalForm'), ...rerun],
      },
    },
    'filter-status': {
      componentId: 'filter-status',
      componentType: 'Select',
      props: { value: { value: sessionOr('filters.status', 'active') } },
      events: { valueChange: [setState('filters.status', selected), ...rerun] },
    },
    'filter-municipality': {
      componentId: 'filter-municipality',
      componentType: 'TextInput',
      props: { value: { value: sessionOr('filters.municipalityId', '') } },
      events: {
        changeText: [
          setState('filters.municipalityId', municipality, {
            source: municipality,
            operator: 'neq',
            value: literal(''),
          }),
          deleteState('filters.municipalityId', {
            source: municipality,
            operator: 'eq',
            value: literal(''),
          }),
        ],
        clear: [deleteState('filters.municipalityId')],
      },
    },
    'filter-browse-location': {
      componentId: 'filter-browse-location',
      componentType: 'Button',
      props: {
        disabled: {
          value: {
            kind: 'lookup',
            source: sessionOr('filters.canton', ''),
            cases: [{ key: '', value: literal(true) }],
            fallback: literal(false),
          },
        },
      },
      events: {
        press: [deleteState('search.query'), ...createAcquisitionSearchEvents('location')],
      },
    },
  };
}

/*** Bind the result count, truthful provider notices, rows, selection and continuation. */
function createResultBindings(): ComponentDataBindingRegistry {
  const count: BindingExpression = {
    kind: 'transform',
    value: searchRows(),
    transforms: ['length'],
  };
  const uid: BindingExpression = { capability: 'context.match', path: 'value.uid' };

  return {
    'search-count': textBinding('search-count', {
      kind: 'lookup',
      source: count,
      cases: [{ key: 1, value: literal('1 company') }],
      fallback: {
        kind: 'string',
        parts: [{ kind: 'transform', value: count, transforms: ['string'] }, literal(' companies')],
      },
    }),
    'search-status': textBinding('search-status', {
      kind: 'lookup',
      source: searchResult('status'),
      cases: [
        { key: 'loading', value: literal('Searching…') },
        { key: 'empty', value: literal('No companies found.') },
        { key: 'success', value: literal('') },
        { key: 'partial', value: literal('') },
        { key: 'error', value: literal('') },
      ],
      fallback: literal('Search by company name (at least 3 characters) or UID.'),
    }),
    'search-zefix-notice': textBinding('search-zefix-notice', {
      kind: 'lookup',
      source: providerNotice('Zefix', 'skipped', 'skipped'),
      cases: [
        {
          key: 'skipped',
          value: literal('Clear the legal-form filter to look up a UID in Zefix.'),
        },
      ],
      fallback: providerNotice('Zefix', 'error', 'Zefix results are unavailable right now.'),
    }),
    'search-lindas-notice': textBinding('search-lindas-notice', {
      kind: 'lookup',
      source: providerNotice('LINDAS', 'skipped', 'skipped'),
      cases: [
        {
          key: 'skipped',
          value: literal('LINDAS cannot filter by legal form and was not searched.'),
        },
      ],
      fallback: providerNotice('LINDAS', 'error', 'LINDAS results are unavailable right now.'),
    }),
    'search-results': {
      componentId: 'search-results',
      componentType: 'FlatList',
      events: { endReached: [{ target: { continueSearch: SEARCH_RESULT } }] },
    },
    'search-result-row': {
      componentId: 'search-result-row',
      componentType: 'View',
      props: { borderColor: { value: isRoutedCompany() } },
    },
    'search-result-open': {
      componentId: 'search-result-open',
      componentType: 'Pressable',
      events: {
        press: [
          deleteState('list.status.add'),
          {
            target: {
              capability: 'navigator.navigate',
              input: { route: literal('company'), params: { kind: 'object', fields: { uid } } },
            },
          },
        ],
      },
    },
    'search-result-name': textBinding('search-result-name', {
      kind: 'fallback',
      value: { capability: 'context.match', path: 'value.name' },
      fallback: literal('Name unavailable.'),
    }),
    'search-result-uid': textBinding('search-result-uid', uid),
    'search-result-seat': textBinding('search-result-seat', {
      kind: 'fallback',
      value: { capability: 'context.match', path: 'value.legalSeat' },
      fallback: literal('Legal seat unavailable.'),
    }),
    'search-result-sources': textBinding('search-result-sources', {
      kind: 'string',
      parts: [
        literal('Source: '),
        {
          kind: 'lookup',
          source: {
            kind: 'transform',
            value: { capability: 'context.match', path: 'sources' },
            transforms: ['length'],
          },
          cases: [{ key: 2, value: literal('Zefix and LINDAS') }],
          fallback: { capability: 'context.match', path: 'sources.0' },
        },
      ],
    }),
  };
}

/*** Create the Companies master screen and its declarative search, filter and result bindings. */
export default function createAcquisitionSearchScreen(): {
  readonly bindings: ComponentDataBindingRegistry;
  readonly screen: ScreenSpec;
} {
  return {
    bindings: {
      'acquisition-sign-out': createAcquisitionSignOutBinding('acquisition-sign-out'),
      'company-search': createSearchInputBinding(),
      ...createFilterBindings(),
      ...createResultBindings(),
    },
    screen: createScreen(),
  };
}
