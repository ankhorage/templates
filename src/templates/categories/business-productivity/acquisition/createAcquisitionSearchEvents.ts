import type {
  BindingExpression,
  BindingFederatedSearch,
  BindingSearchProvider,
  EventBinding,
} from '@ankhorage/contracts';

/** The one result slot that retains the merged company search of the Companies screen. */
const SEARCH_RESULT = 'acquisition.search';

/** LINDAS pages stay below the trusted host maximum of one hundred companies. */
const LINDAS_PAGE_SIZE = 25;

/*** Read one Runtime session value below the Acquisition namespace. */
function session(path: string): BindingExpression {
  return { capability: 'state.acquisition', path };
}

/*** Read the normalized query that the matched classification rule passes to its providers. */
function query(): BindingExpression {
  return { capability: 'runtime.search.query' };
}

/*** Create a literal binding expression. */
function literal(value: number | string): BindingExpression {
  return { kind: 'literal', value };
}

/*** Project published Zefix companies into the shared result fields. */
function zefixProvider(
  operation: 'company.get-by-uid' | 'company.search',
  input: BindingSearchProvider['input'],
  filters?: BindingSearchProvider['filters'],
): BindingSearchProvider {
  return {
    id: 'Zefix',
    capability: `api.zefix.${operation}`,
    fields: {
      uid: 'uid',
      name: 'name',
      legalSeat: 'legalSeat',
      canton: 'canton',
      status: 'status',
    },
    ...(input === undefined ? {} : { input }),
    ...(filters === undefined ? {} : { filters }),
  };
}

/*** Project curated LINDAS companies into the shared result fields. */
function lindasProvider(
  operation: 'company.search-by-text' | 'company.search-by-uid',
  input: BindingSearchProvider['input'],
): BindingSearchProvider {
  return {
    id: 'LINDAS',
    capability: `api.lindas-zefix.${operation}`,
    fields: { uid: 'uid', name: 'legalName', legalSeat: 'municipalityName' },
    ...(input === undefined ? {} : { input }),
  };
}

/*** Classify one committed query as a UID or a company name and merge both providers by UID. */
function companySearch(committed: BindingExpression): BindingFederatedSearch {
  return {
    identity: { field: 'uid', normalize: { remove: ['-', '.', ' '], transforms: ['uppercase'] } },
    query: committed,
    result: SEARCH_RESULT,
    filters: { legalForm: session('filters.legalForm') },
    rules: [
      {
        id: 'uid',
        normalize: { remove: ['-', '.', ' '], transforms: ['trim', 'uppercase'] },
        pattern: 'CHE[0-9]{9}',
        providers: [
          zefixProvider('company.get-by-uid', { id: query() }),
          lindasProvider('company.search-by-uid', {
            uid: query(),
            limit: literal(LINDAS_PAGE_SIZE),
          }),
        ],
      },
      {
        id: 'name',
        // Zefix needs three characters; LINDAS text search accepts at most one hundred.
        normalize: { transforms: ['trim'] },
        pattern: '.{3,100}',
        providers: [
          zefixProvider(
            'company.search',
            {
              name: query(),
              canton: session('filters.canton'),
              activeOnly: {
                kind: 'lookup',
                source: session('filters.status'),
                cases: [{ key: 'all', value: { kind: 'literal', value: false } }],
                fallback: { kind: 'literal', value: true },
              },
            },
            { legalForm: 'legalFormUid' },
          ),
          {
            ...lindasProvider('company.search-by-text', {
              text: query(),
              limit: literal(LINDAS_PAGE_SIZE),
              cantonId: session('filters.cantonId'),
            }),
            pagination: { kind: 'offset', input: 'offset' },
          },
        ],
      },
    ],
  };
}

/*** Browse registered companies of one FSO canton, optionally narrowed to one municipality. */
function locationSearch(): BindingFederatedSearch {
  return {
    identity: { field: 'uid', normalize: { remove: ['-', '.', ' '], transforms: ['uppercase'] } },
    query: { kind: 'transform', value: session('filters.cantonId'), transforms: ['string'] },
    result: SEARCH_RESULT,
    // LINDAS declares no legal-form filter, so a selected legal form skips it instead of being ignored.
    filters: { legalForm: session('filters.legalForm') },
    rules: [
      {
        id: 'location',
        pattern: '[0-9]+',
        providers: [
          {
            id: 'LINDAS',
            capability: 'api.lindas-zefix.company.discover',
            items: 'results.bindings',
            fields: {
              uid: 'uid.value',
              name: 'legalName.value',
              legalSeat: 'municipalityName.value',
            },
            input: {
              cantonId: { kind: 'transform', value: query(), transforms: ['number'] },
              municipalityId: {
                kind: 'transform',
                value: session('filters.municipalityId'),
                transforms: ['number'],
              },
              limit: literal(LINDAS_PAGE_SIZE),
            },
            pagination: { kind: 'offset', input: 'offset' },
          },
        ],
      },
    ],
  };
}

/***
 * Create the event bindings of one committed search. `query` reruns the committed name or UID after
 * discarding the previous pages; `location` browses the selected canton; `reset` only clears.
 */
export default function createAcquisitionSearchEvents(
  mode: 'location' | 'query' | 'reset',
): readonly EventBinding[] {
  // A blank query cancels the retained search, so changed provider inputs never reuse old pages.
  const reset: EventBinding = { target: companySearch(literal('')) };
  if (mode === 'reset') return [reset];

  return [
    reset,
    { target: mode === 'location' ? locationSearch() : companySearch(session('search.query')) },
  ];
}
