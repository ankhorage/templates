import {
  DEFAULT_AUTH_FLOW,
  type AppManifest,
  type BindingExpression,
  type ComponentDataBindingRegistry,
  type EventBinding,
  type UiNode,
} from '@ankhorage/contracts';
import type { InfraAuthSpec } from '@ankhorage/contracts/infra';
import { createLindasZefixOpenDataApi, createZefixPublicRestApi } from '@ankhorage/data-sources';

import createAcquisitionDatabase from './createAcquisitionDatabase.js';
import createAcquisitionListScreen from './createAcquisitionListScreen.js';
import createAcquisitionSignOutBinding from './createAcquisitionSignOutBinding.js';
import createAcquisitionSignOutNode from './createAcquisitionSignOutNode.js';
import { createHeadingNode } from '../../../../internal/createHeadingNode.js';
import { createTextNode } from '../../../../internal/createTextNode.js';

/*** Create the provider-neutral sign-in and profile policy; every environment owns its own copy and there is no public sign-up. */
function createAcquisitionAuth() {
  return {
    provider: 'neon',
    scope: 'global',
    flow: {
      signInRoute: DEFAULT_AUTH_FLOW.signInRoute,
      signOutRoute: DEFAULT_AUTH_FLOW.signInRoute,
      forgotPasswordRoute: DEFAULT_AUTH_FLOW.forgotPasswordRoute,
      postSignInRoute: DEFAULT_AUTH_FLOW.postSignInRoute,
      unauthorizedRoute: DEFAULT_AUTH_FLOW.unauthorizedRoute,
    },
    signIn: { identifiers: ['email'] },
    profile: { fields: ['email', 'firstName', 'lastName'] },
  } as const satisfies InfraAuthSpec;
}

/*** Select one Neon branch database; each environment owns separate data and Neon Auth state. */
function neonDatabase(branch: 'development' | 'production') {
  return {
    provider: 'neon',
    project: {
      name: 'acquisition',
      regionId: 'aws-eu-central-1',
      credentials: { source: 'control-plane', name: 'neon' },
    },
    branch: { name: branch },
    database: { name: 'acquisition' },
  } as const;
}

/*** Return the one portable, draft-stage Acquisition app manifest. */
export default function createAppManifest(): AppManifest {
  return structuredClone(manifest);
}

const database = createAcquisitionDatabase();
const acquisitionList = createAcquisitionListScreen();

/** Runtime result slot that retains the published Zefix legal-form list for the screen session. */
const ZEFIX_LEGAL_FORMS_RESULT = 'acquisition.zefix.legalForms';

/** Runtime result slot that retains the current bounded LINDAS discovery page. */
const LINDAS_DISCOVERY_RESULT = 'acquisition.lindas.discovery';

/** The fixed-size LINDAS page is below the Worker host maximum of one hundred companies. */
const LINDAS_DISCOVERY_PAGE_SIZE = 25;

/*** Persist one manifest event value only in the active Runtime session. */
function setSessionState(
  path: string,
  capability: `${string}.${string}`,
  valuePath: string,
): EventBinding {
  return {
    target: {
      capability: 'state.set',
      input: {
        path: { kind: 'literal', value: path },
        value: { capability, path: valuePath },
      },
    },
  };
}

/*** Read the UID whose detail is currently active without coupling table activation to checkbox selection. */
function activeCompanyUid(): BindingExpression {
  return { capability: 'state.acquisition', path: 'activeCompanyUid' };
}

/** Project the SPARQL bindings returned by LINDAS into the same company-row shape ZORA renders. */
function lindasDiscoveryRows(): BindingExpression {
  return {
    kind: 'fallback',
    value: {
      kind: 'filter',
      source: {
        kind: 'project',
        source: {
          capability: 'api.lindas-zefix.company.discover',
          result: LINDAS_DISCOVERY_RESULT,
          path: 'results.bindings',
        },
        fields: {
          canton: 'canton.value',
          legalForm: 'legalForm.value',
          legalSeat: 'municipalityName.value',
          name: 'legalName.value',
          uid: 'uid.value',
        },
      },
      rules: [],
      existence: [
        { path: 'uid', operator: 'exists' },
        { path: 'name', operator: 'exists' },
      ],
    },
    fallback: { kind: 'literal', value: [] },
  };
}

/*** Project Zefix search rows and apply local restrictions only to the full-company UID response. */
function zefixSearchRows(): BindingExpression {
  const lastSearchMode: BindingExpression = {
    kind: 'fallback',
    value: { capability: 'state.acquisition', path: 'lastSearchMode' },
    fallback: { kind: 'literal', value: 'name' },
  };
  const uidCanton: BindingExpression = {
    kind: 'lookup',
    source: lastSearchMode,
    cases: [
      {
        key: 'uid',
        value: {
          kind: 'fallback',
          value: { capability: 'state.acquisition', path: 'canton' },
          fallback: { kind: 'literal', value: '' },
        },
      },
    ],
    fallback: { kind: 'literal', value: '' },
  };
  const uidStatus: BindingExpression = {
    kind: 'lookup',
    source: lastSearchMode,
    cases: [
      {
        key: 'uid',
        value: {
          kind: 'fallback',
          value: { capability: 'state.acquisition', path: 'status' },
          fallback: { kind: 'literal', value: 'active' },
        },
      },
    ],
    fallback: { kind: 'literal', value: 'all' },
  };

  return {
    kind: 'fallback',
    value: {
      kind: 'filter',
      source: { capability: 'api.zefix.company.search', result: 'acquisition.zefix.search' },
      rules: [
        {
          path: 'canton',
          value: uidCanton,
          when: {
            source: uidCanton,
            operator: 'neq',
            value: { kind: 'literal', value: '' },
          },
        },
        {
          path: 'status',
          value: { kind: 'literal', value: 'ACTIVE' },
          when: {
            source: uidStatus,
            operator: 'eq',
            value: { kind: 'literal', value: 'active' },
          },
        },
      ],
    },
    fallback: { kind: 'literal', value: [] },
  };
}

/*** Project the published Zefix legal-form list into Select options using the provider-supplied English labels. */
function zefixLegalFormOptions(): BindingExpression {
  return {
    kind: 'filter',
    source: {
      kind: 'project',
      source: {
        kind: 'filter',
        source: { capability: 'api.zefix.legal-form.list', result: ZEFIX_LEGAL_FORMS_RESULT },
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
  };
}

/*** Read the selected legal-form UID, which stays undefined while no legal form is selected. */
function legalFormSelection(): BindingExpression {
  return { capability: 'state.acquisition', path: 'legalForm' };
}

/** Reset the company detail before replacing its result source. */
function resetCompanyDetail(when?: EventBinding['when']): readonly EventBinding[] {
  return [
    {
      target: {
        capability: 'state.delete',
        input: { path: { kind: 'literal', value: 'acquisition.selectedCompany' } },
      },
      ...(when === undefined ? {} : { when }),
    },
    {
      target: {
        capability: 'state.delete',
        input: { path: { kind: 'literal', value: 'acquisition.activeCompanyUid' } },
      },
      ...(when === undefined ? {} : { when }),
    },
    {
      target: {
        capability: 'state.set',
        input: {
          path: { kind: 'literal', value: 'acquisition.activePane' },
          value: { kind: 'literal', value: 'master' },
        },
      },
      ...(when === undefined ? {} : { when }),
    },
  ];
}

/*** Build the one explicit, non-empty name-or-UID Zefix search operation shared by both controls. */
function companySearchBindings(): readonly EventBinding[] {
  const query: BindingExpression = {
    kind: 'transform',
    value: { capability: 'state.acquisition', path: 'searchQuery' },
    transforms: ['trim'],
  };
  const queryLength: BindingExpression = {
    kind: 'transform',
    value: query,
    transforms: ['length'],
  };
  const searchMode: BindingExpression = {
    kind: 'fallback',
    value: { capability: 'state.acquisition', path: 'searchMode' },
    fallback: { kind: 'literal', value: 'name' },
  };
  const hasQueryForMode = (mode: 'name' | 'uid'): BindingExpression => ({
    kind: 'lookup',
    source: searchMode,
    cases: [{ key: mode, value: queryLength }],
    fallback: { kind: 'literal', value: 0 },
  });
  const clearCompanyDetail = (mode: 'name' | 'uid'): readonly EventBinding[] => [
    ...resetCompanyDetail({
      source: hasQueryForMode(mode),
      operator: 'neq',
      value: { kind: 'literal', value: 0 },
    }),
    {
      target: {
        capability: 'state.set',
        input: {
          path: { kind: 'literal', value: 'acquisition.lastSearchMode' },
          value: { kind: 'literal', value: mode },
        },
      },
      when: {
        source: hasQueryForMode(mode),
        operator: 'neq',
        value: { kind: 'literal', value: 0 },
      },
    },
  ];

  return [
    ...clearCompanyDetail('name'),
    {
      target: {
        capability: 'api.zefix.company.search',
        input: {
          body: {
            kind: 'object',
            fields: {
              name: query,
              canton: {
                kind: 'fallback',
                value: { capability: 'state.acquisition', path: 'canton' },
                fallback: { kind: 'literal', value: '' },
              },
              // Runtime omits object fields that resolve to undefined, so an unselected legal form sends no legalFormUid.
              legalFormUid: legalFormSelection(),
              activeOnly: {
                kind: 'fallback',
                value: { capability: 'state.acquisition', path: 'activeOnly' },
                fallback: { kind: 'literal', value: true },
              },
            },
          },
        },
        result: 'acquisition.zefix.search',
      },
      when: {
        source: hasQueryForMode('name'),
        operator: 'neq',
        value: { kind: 'literal', value: 0 },
      },
    },
    ...clearCompanyDetail('uid'),
    {
      target: {
        capability: 'api.zefix.company.get-by-uid',
        input: { id: query },
        result: 'acquisition.zefix.search',
      },
      when: {
        source: hasQueryForMode('uid'),
        operator: 'neq',
        value: { kind: 'literal', value: 0 },
      },
    },
  ];
}

/** Build the bounded LINDAS discovery operation from verified numeric FSO identifiers. */
function lindasDiscoveryBindings(): readonly EventBinding[] {
  return [
    ...resetCompanyDetail(),
    {
      target: {
        capability: 'api.lindas-zefix.company.discover',
        input: {
          cantonId: {
            kind: 'transform',
            value: {
              kind: 'fallback',
              value: { capability: 'state.acquisition', path: 'lindas.cantonId' },
              fallback: { kind: 'literal', value: '2' },
            },
            transforms: ['number'],
          },
          limit: { kind: 'literal', value: LINDAS_DISCOVERY_PAGE_SIZE },
          municipalityId: {
            kind: 'transform',
            value: { capability: 'state.acquisition', path: 'lindas.municipalityId' },
            transforms: ['number'],
          },
          offset: {
            kind: 'transform',
            value: {
              kind: 'fallback',
              value: { capability: 'state.acquisition', path: 'lindas.offset' },
              fallback: { kind: 'literal', value: '0' },
            },
            transforms: ['number'],
          },
        },
        result: LINDAS_DISCOVERY_RESULT,
      },
    },
  ];
}

/** Load the canonical Zefix detail and open it for a selected discovery row UID. */
function companyResultActivateBindings(): readonly EventBinding[] {
  return [
    {
      target: {
        capability: 'api.zefix.company.get-by-uid',
        input: { id: { capability: 'dataTable.rowActivate', path: 'payload.rowId' } },
        result: 'acquisition.zefix.company',
      },
      when: {
        source: { capability: 'dataTable.rowActivate', path: 'payload.rowId' },
        operator: 'neq',
        value: activeCompanyUid(),
      },
    },
    {
      target: {
        capability: 'state.set',
        input: {
          path: { kind: 'literal', value: 'acquisition.selectedCompany' },
          value: {
            kind: 'fallback',
            value: {
              capability: 'api.zefix.company.get-by-uid',
              result: 'acquisition.zefix.company',
              path: '0',
            },
            fallback: { kind: 'literal', value: null },
          },
        },
      },
    },
    {
      target: {
        capability: 'state.set',
        input: {
          path: { kind: 'literal', value: 'acquisition.activeCompanyUid' },
          value: { capability: 'dataTable.rowActivate', path: 'payload.rowId' },
        },
      },
    },
    {
      target: {
        capability: 'state.set',
        input: {
          path: { kind: 'literal', value: 'acquisition.activePane' },
          value: { kind: 'literal', value: 'detail' },
        },
      },
    },
    {
      target: {
        capability: 'state.delete',
        input: { path: { kind: 'literal', value: 'acquisition.list.status.add' } },
      },
    },
  ];
}

/*** Build the production detail projection without mixing Zefix identities with fictional CRM data. */
function companyDetailNodes(): UiNode[] {
  return [
    {
      id: 'company-summary',
      type: 'View',
      props: {
        direction: 'row',
        wrap: true,
        gap: 'm',
        align: 'flex-start',
        accessibilityLabel: 'Selected company summary',
      },
      children: [
        {
          id: 'company-mark',
          type: 'Image',
          props: {
            source: { mediaId: 'company-placeholder' },
            alt: 'Neutral company placeholder',
            width: 64,
            height: 64,
            radius: 'm',
          },
        },
        {
          id: 'company-identity',
          type: 'View',
          props: { flex: 1, minWidth: 240, gap: 'xs' },
          children: [
            createHeadingNode('company-title', 'Select a company', 2),
            createTextNode('company-uid', 'Select a Zefix result to view its UID.', 'bodySmall'),
          ],
        },
        {
          id: 'company-actions',
          type: 'View',
          props: {
            direction: 'row',
            wrap: true,
            gap: 's',
            accessibilityLabel: 'Company actions',
          },
          children: [
            {
              id: 'company-add-to-list',
              type: 'Button',
              props: { children: 'Add to Acquisition list', variant: 'solid' },
            },
            createTextNode('company-add-status', '', 'bodySmall'),
          ],
        },
      ],
    },
    createHeadingNode('company-overview', 'Overview', 2),
    {
      id: 'company-overview-grid',
      type: 'Grid',
      props: { cols: 2, minItemWidth: 320, gap: 'm', accessibilityLabel: 'Company overview' },
      children: [
        {
          id: 'company-overview-left',
          type: 'View',
          props: { gap: 'm' },
          children: [
            {
              id: 'company-basics',
              type: 'Card',
              props: { title: 'Company Basics', tone: 'default' },
              children: [
                { id: 'company-basics-list', type: 'DescriptionList', props: { items: [] } },
              ],
            },
          ],
        },
        {
          id: 'company-overview-right',
          type: 'View',
          props: { gap: 'm' },
          children: [
            {
              id: 'company-acquisition-list-card',
              type: 'Card',
              props: {
                title: 'Acquisition list',
                description:
                  'Add this company to your persisted Acquisition list to manage its status, follow-ups, contacts, notes and activity history there.',
              },
              children: [],
            },
          ],
        },
      ],
    },
  ];
}

/*** Authenticate with the SignInForm values, then continue to the configured post-sign-in route only after success. */
const SIGN_IN_RESULT_SLOT = 'acquisition.auth.signIn';
const signInBinding: ComponentDataBindingRegistry[string] = {
  componentId: 'sign-in-form',
  componentType: 'SignInForm',
  events: {
    submit: [
      {
        target: {
          capability: 'auth.signIn',
          input: {
            identifier: {
              kind: 'object',
              fields: {
                kind: { capability: 'signInForm.submit', path: 'payload.identifierKind' },
                value: { capability: 'signInForm.submit', path: 'payload.identifier' },
              },
            },
            password: { capability: 'signInForm.submit', path: 'payload.secret' },
          },
          result: SIGN_IN_RESULT_SLOT,
        },
      },
      {
        target: {
          capability: 'navigator.navigate',
          input: { route: { kind: 'literal', value: DEFAULT_AUTH_FLOW.postSignInRoute } },
        },
        when: {
          source: { capability: 'auth.signIn', result: SIGN_IN_RESULT_SLOT },
          operator: 'exists',
        },
      },
    ],
  },
};

/*** Bind one detail text node to the selected Zefix company without inventing a local projection. */
function createSelectedCompanyTextBinding(
  componentId: string,
  path: string,
  fallback: string,
): ComponentDataBindingRegistry[string] {
  return {
    componentId,
    componentType: 'Text',
    props: {
      text: {
        value: {
          kind: 'fallback',
          value: {
            capability: 'state.acquisition',
            path: `selectedCompany.${path}`,
          },
          fallback: { kind: 'literal', value: fallback },
        },
      },
    },
  };
}

/*** Describe one Company Basics entry of the selected Zefix result. */
function selectedCompanyBasicsItem(
  id: string,
  label: string,
  icon: string,
  path: string,
  fallback: string,
): BindingExpression {
  return {
    kind: 'object',
    fields: {
      id: { kind: 'literal', value: id },
      label: { kind: 'literal', value: label },
      icon: { kind: 'literal', value: { name: icon, provider: 'Ionicons' } },
      value: {
        kind: 'fallback',
        value: {
          kind: 'transform',
          value: { capability: 'state.acquisition', path: `selectedCompany.${path}` },
          transforms: ['string'],
        },
        fallback: { kind: 'literal', value: fallback },
      },
    },
  };
}

/*** Project the selected Zefix result into the Company Basics entries. */
function selectedCompanyBasicsItems(): BindingExpression {
  return {
    kind: 'array',
    items: [
      selectedCompanyBasicsItem(
        'name',
        'Company name',
        'person-outline',
        'name',
        'No company selected.',
      ),
      selectedCompanyBasicsItem('uid', 'UID', 'business-outline', 'uid', 'UID unavailable.'),
      selectedCompanyBasicsItem(
        'location',
        'Location',
        'location-outline',
        'legalSeat',
        'Legal seat unavailable.',
      ),
      selectedCompanyBasicsItem(
        'legal-form',
        'Legal form',
        'layers-outline',
        'legalForm.uid',
        'Legal form unavailable.',
      ),
      selectedCompanyBasicsItem(
        'status',
        'Status',
        'pulse-outline',
        'status',
        'Status unavailable.',
      ),
    ],
  };
}

/*** Bind a company result table to its rows, active company, and row activation. */
function createCompanyResultTableBinding(
  componentId: string,
  rows: BindingExpression,
): ComponentDataBindingRegistry[string] {
  return {
    componentId,
    componentType: 'DataTable',
    props: {
      rows: {
        value: rows,
        loading: { state: 'loading', value: { kind: 'literal', value: [] } },
        empty: { state: 'empty', value: { kind: 'literal', value: [] } },
        error: { state: 'error', value: { kind: 'literal', value: [] } },
      },
      activeRowId: {
        value: {
          kind: 'fallback',
          value: activeCompanyUid(),
          fallback: { kind: 'literal', value: '' },
        },
      },
    },
    events: { rowActivate: companyResultActivateBindings() },
  };
}

const bindings: ComponentDataBindingRegistry = {
  'sign-in-form': signInBinding,
  'acquisition-sign-out': createAcquisitionSignOutBinding('acquisition-sign-out'),
  'company-search': {
    componentId: 'company-search',
    componentType: 'SearchInput',
    props: {
      value: {
        value: {
          kind: 'fallback',
          value: { capability: 'state.acquisition', path: 'searchQuery' },
          fallback: { kind: 'literal', value: '' },
        },
      },
    },
    events: {
      valueChange: [
        {
          target: {
            capability: 'state.set',
            input: {
              path: { kind: 'literal', value: 'acquisition.searchQuery' },
              value: {
                kind: 'transform',
                value: { capability: 'searchInput.valueChange', path: 'payload.value' },
                transforms: ['trim'],
              },
            },
          },
        },
      ],
      clear: [
        {
          target: {
            capability: 'state.set',
            input: {
              path: { kind: 'literal', value: 'acquisition.searchQuery' },
              value: { kind: 'literal', value: '' },
            },
          },
        },
      ],
      submit: [...companySearchBindings()],
    },
  },
  'company-search-submit': {
    componentId: 'company-search-submit',
    componentType: 'Button',
    events: { press: companySearchBindings() },
  },
  'search-mode': {
    componentId: 'search-mode',
    componentType: 'Select',
    props: {
      value: {
        value: {
          kind: 'fallback',
          value: { capability: 'state.acquisition', path: 'searchMode' },
          fallback: { kind: 'literal', value: 'name' },
        },
      },
    },
    events: {
      valueChange: [
        setSessionState('acquisition.searchMode', 'select.valueChange', 'payload.value'),
      ],
    },
  },
  'filter-canton': {
    componentId: 'filter-canton',
    componentType: 'Select',
    props: {
      value: {
        value: {
          kind: 'fallback',
          value: { capability: 'state.acquisition', path: 'canton' },
          fallback: { kind: 'literal', value: '' },
        },
      },
    },
    events: {
      valueChange: [setSessionState('acquisition.canton', 'select.valueChange', 'payload.value')],
    },
  },
  'filter-legal-form': {
    componentId: 'filter-legal-form',
    componentType: 'Select',
    props: {
      options: {
        value: zefixLegalFormOptions(),
        loading: { state: 'loading', value: { kind: 'literal', value: [] } },
        empty: { state: 'empty', value: { kind: 'literal', value: [] } },
        error: { state: 'error', value: { kind: 'literal', value: [] } },
      },
      value: {
        value: {
          kind: 'fallback',
          value: legalFormSelection(),
          fallback: { kind: 'literal', value: '' },
        },
      },
    },
    events: {
      valueChange: [
        {
          ...setSessionState('acquisition.legalForm', 'select.valueChange', 'payload.value'),
          // An option without a provider UID has no identity and must not become a filter.
          when: {
            source: { capability: 'select.valueChange', path: 'payload.value' },
            operator: 'exists',
          },
        },
      ],
    },
  },
  'filter-legal-form-clear': {
    componentId: 'filter-legal-form-clear',
    componentType: 'Button',
    events: {
      press: [
        {
          target: {
            capability: 'state.delete',
            input: { path: { kind: 'literal', value: 'acquisition.legalForm' } },
          },
        },
      ],
    },
  },
  'filter-status': {
    componentId: 'filter-status',
    componentType: 'Select',
    props: {
      value: {
        value: {
          kind: 'fallback',
          value: { capability: 'state.acquisition', path: 'status' },
          fallback: { kind: 'literal', value: 'active' },
        },
      },
    },
    events: {
      valueChange: [
        setSessionState('acquisition.status', 'select.valueChange', 'payload.value'),
        {
          target: {
            capability: 'state.set',
            input: {
              path: { kind: 'literal', value: 'acquisition.activeOnly' },
              value: {
                kind: 'lookup',
                source: { capability: 'select.valueChange', path: 'payload.value' },
                cases: [{ key: 'active', value: { kind: 'literal', value: true } }],
                fallback: { kind: 'literal', value: false },
              },
            },
          },
        },
      ],
    },
  },
  'lindas-canton': {
    componentId: 'lindas-canton',
    componentType: 'Select',
    props: {
      value: {
        value: {
          kind: 'fallback',
          value: { capability: 'state.acquisition', path: 'lindas.cantonId' },
          fallback: { kind: 'literal', value: '2' },
        },
      },
    },
    events: {
      valueChange: [
        setSessionState('acquisition.lindas.cantonId', 'select.valueChange', 'payload.value'),
        {
          target: {
            capability: 'state.delete',
            input: { path: { kind: 'literal', value: 'acquisition.lindas.municipalityId' } },
          },
        },
      ],
    },
  },
  'lindas-municipality': {
    componentId: 'lindas-municipality',
    componentType: 'TextInput',
    props: {
      value: {
        value: {
          kind: 'fallback',
          value: { capability: 'state.acquisition', path: 'lindas.municipalityId' },
          fallback: { kind: 'literal', value: '' },
        },
      },
    },
    events: {
      changeText: [
        {
          ...setSessionState(
            'acquisition.lindas.municipalityId',
            'textInput.changeText',
            'payload.value',
          ),
          when: {
            source: { capability: 'textInput.changeText', path: 'payload.value' },
            operator: 'neq',
            value: { kind: 'literal', value: '' },
          },
        },
        {
          target: {
            capability: 'state.delete',
            input: { path: { kind: 'literal', value: 'acquisition.lindas.municipalityId' } },
          },
          when: {
            source: { capability: 'textInput.changeText', path: 'payload.value' },
            operator: 'eq',
            value: { kind: 'literal', value: '' },
          },
        },
      ],
    },
  },
  'lindas-page': {
    componentId: 'lindas-page',
    componentType: 'TextInput',
    props: {
      value: {
        value: {
          kind: 'fallback',
          value: { capability: 'state.acquisition', path: 'lindas.offset' },
          fallback: { kind: 'literal', value: '0' },
        },
      },
    },
    events: {
      changeText: [
        setSessionState('acquisition.lindas.offset', 'textInput.changeText', 'payload.value'),
      ],
    },
  },
  'lindas-discover': {
    componentId: 'lindas-discover',
    componentType: 'Button',
    events: { press: lindasDiscoveryBindings() },
  },
  'lindas-discovery-count': {
    componentId: 'lindas-discovery-count',
    componentType: 'Text',
    props: {
      text: {
        value: {
          kind: 'fallback',
          value: { kind: 'transform', value: lindasDiscoveryRows(), transforms: ['length'] },
          fallback: { kind: 'literal', value: '0' },
        },
        loading: { state: 'loading', value: { kind: 'literal', value: 'Discovering companies…' } },
        empty: { state: 'empty', value: { kind: 'literal', value: '0' } },
        error: {
          state: 'error',
          value: { kind: 'literal', value: 'Discovery unavailable. Please try again.' },
        },
      },
    },
  },
  'lindas-discovery-results': createCompanyResultTableBinding(
    'lindas-discovery-results',
    lindasDiscoveryRows(),
  ),
  'acquisition-master-detail': {
    componentId: 'acquisition-master-detail',
    componentType: 'MasterDetail',
    props: {
      activePane: {
        value: {
          kind: 'fallback',
          value: { capability: 'state.acquisition', path: 'activePane' },
          fallback: { kind: 'literal', value: 'master' },
        },
      },
    },
  },
  'zefix-result-count': {
    componentId: 'zefix-result-count',
    componentType: 'Text',
    props: {
      text: {
        value: {
          kind: 'fallback',
          value: {
            kind: 'transform',
            value: zefixSearchRows(),
            transforms: ['length'],
          },
          fallback: { kind: 'literal', value: '0' },
        },
        loading: { state: 'loading', value: { kind: 'literal', value: 'Loading companies…' } },
        empty: { state: 'empty', value: { kind: 'literal', value: '0' } },
        error: {
          state: 'error',
          value: { kind: 'literal', value: 'Search unavailable. Please try again.' },
        },
      },
    },
  },
  'company-title': {
    componentId: 'company-title',
    componentType: 'Heading',
    props: {
      text: {
        value: {
          kind: 'fallback',
          value: {
            capability: 'state.acquisition',
            path: 'selectedCompany.name',
          },
          fallback: { kind: 'literal', value: 'Select a company' },
        },
      },
    },
  },
  'company-uid': createSelectedCompanyTextBinding('company-uid', 'uid', 'UID unavailable.'),
  'company-basics-list': {
    componentId: 'company-basics-list',
    componentType: 'DescriptionList',
    props: { items: { value: selectedCompanyBasicsItems() } },
  },
  'company-back': {
    componentId: 'company-back',
    componentType: 'Button',
    events: {
      press: [
        {
          target: {
            capability: 'state.set',
            input: {
              path: { kind: 'literal', value: 'acquisition.activePane' },
              value: { kind: 'literal', value: 'master' },
            },
          },
        },
      ],
    },
  },
  'zefix-search-results': createCompanyResultTableBinding(
    'zefix-search-results',
    zefixSearchRows(),
  ),
};

const manifest = {
  metadata: {
    name: 'Acquisition',
    slug: 'acquisition',
    version: '1.0.0',
    category: 'business_productivity',
    themeId: 'acquisition',
  },
  themes: {
    acquisition: {
      id: 'acquisition',
      name: 'Acquisition',
      light: { primaryColor: '#7C3AED', harmony: 'analogous' },
      dark: { primaryColor: '#A78BFA', harmony: 'analogous' },
      colors: {
        definitions: {
          'sidebar-light': '#23194B',
          'sidebar-dark': '#1B1145',
          'sidebar-text': '#F8F7FF',
          'sidebar-selected-light': '#8442E6',
          'sidebar-selected-dark': '#A855F7',
        },
        mapping: { light: { strategy: 'generated' }, dark: { strategy: 'generated' } },
      },
      navigation: {
        light: {
          background: { color: 'sidebar-light', step: 500 },
          foreground: { color: 'sidebar-text', step: 500 },
          divider: { color: 'sidebar-text', step: 500, alpha: 0.18 },
          selected: { color: 'sidebar-selected-light', step: 500 },
          hover: { color: 'sidebar-text', step: 500, alpha: 0.14 },
          pressed: { color: 'sidebar-text', step: 500, alpha: 0.22 },
          disabled: { color: 'sidebar-text', step: 500, alpha: 0.42 },
          focus: { color: 'sidebar-selected-light', step: 500 },
        },
        dark: {
          background: { color: 'sidebar-dark', step: 500 },
          foreground: { color: 'sidebar-text', step: 500 },
          divider: { color: 'sidebar-text', step: 500, alpha: 0.18 },
          selected: { color: 'sidebar-selected-dark', step: 500 },
          hover: { color: 'sidebar-text', step: 500, alpha: 0.14 },
          pressed: { color: 'sidebar-text', step: 500, alpha: 0.22 },
          disabled: { color: 'sidebar-text', step: 500, alpha: 0.42 },
          focus: { color: 'sidebar-selected-dark', step: 500 },
        },
      },
      tokens: {
        spacing: { none: 0, xs: 4, s: 8, m: 16, l: 24, xl: 32, xxl: 48 },
        radii: { none: 0, s: 8, m: 16, l: 24, full: 9999 },
      },
    },
  },
  activeThemeId: 'acquisition',
  activeThemeMode: 'light',
  settings: { localization: { defaultLocale: 'en', locales: ['en'] } },
  state: { provider: 'legend', persistence: false },
  infra: {
    environments: {
      local: {
        deployment: {
          compute: { provider: 'local' },
          runtime: { provider: 'minikube' },
        },
        // Development uses its own Neon branch database and Neon Auth environment; Zefix results are never persisted.
        database: {
          ...neonDatabase('development'),
          // Infra provisions the declared collections through this development-only reference.
          connection: {
            credentials: { source: 'control-plane', name: 'neon-database-url-development' },
          },
        },
        auth: createAcquisitionAuth(),
      },
      // Compute-free Cloudflare Workers hosting; Neon owns PostgreSQL and Auth. Secret values are
      // control-plane credential references only and never appear in the manifest.
      production: {
        deployment: {
          runtime: {
            provider: 'workers',
            credentials: { source: 'control-plane', name: 'cloudflare' },
            compatibilityDate: '2026-11-01',
            domain: 'acquisition.ankhorage.com',
            assets: { directory: 'dist/web' },
            apiRoutes: ['/api/*'],
            secrets: {
              DATABASE_URL: { source: 'control-plane', name: 'neon-database-url' },
              ZEFIX_CREDENTIALS: { source: 'control-plane', name: 'zefix-credentials' },
              ANKH_AUTH_ALLOWED_SUBJECTS: {
                source: 'control-plane',
                name: 'acquisition-allowed-subjects',
              },
            },
          },
        },
        database: neonDatabase('production'),
        auth: createAcquisitionAuth(),
        // Paced budget for the external APIs, shared by all allowed users and kept per API.
        requestBudget: { limit: 30, windowMs: 60_000, minIntervalMs: 2_000, timeoutMs: 15_000 },
      },
    },
    modules: {},
    apis: {
      'lindas-zefix': createLindasZefixOpenDataApi(),
      zefix: createZefixPublicRestApi(),
      [database.api.id]: database.api,
    },
  },
  dataSources: database.dataSources,
  media: {
    assets: {
      'acquisition-target': {
        id: 'acquisition-target',
        name: 'Acquisition target mark',
        kind: 'image',
        source: { kind: 'bundled', path: 'assets/images/svg/acquisition-target.svg' },
        contentType: 'image/svg+xml',
      },
      'company-placeholder': {
        id: 'company-placeholder',
        name: 'Neutral company placeholder',
        kind: 'image',
        source: { kind: 'bundled', path: 'assets/images/svg/company-placeholder.svg' },
        contentType: 'image/svg+xml',
      },
      'acquisition-flow-mark': {
        id: 'acquisition-flow-mark',
        name: 'Ankhorage Flow mark',
        kind: 'image',
        source: { kind: 'bundled', path: 'assets/images/svg/acquisition-flow-mark.svg' },
        contentType: 'image/svg+xml',
      },
      'acquisition-sidebar-wave': {
        id: 'acquisition-sidebar-wave',
        name: 'Violet sidebar waves',
        kind: 'image',
        source: { kind: 'bundled', path: 'assets/images/svg/acquisition-sidebar-wave.svg' },
        contentType: 'image/svg+xml',
      },
    },
  },
  navigator: {
    type: 'stack',
    implementation: 'native',
    options: { headerShown: false },
    initialRouteName: '(workspace)',
    routes: [
      {
        name: DEFAULT_AUTH_FLOW.signInRoute,
        path: `/${DEFAULT_AUTH_FLOW.signInRoute}`,
        label: 'Sign in',
        screenId: 'sign-in',
      },
      {
        name: '(workspace)',
        guards: ['authenticated'],
        navigator: {
          type: 'tabs',
          implementation: 'headless',
          presentation: 'responsive',
          responsive: { compact: 'bottom', medium: 'rail', expanded: 'sidebar' },
          appearance: {
            background: { themeRole: 'navigation.background' },
            foreground: { themeRole: 'navigation.foreground' },
            divider: { themeRole: 'navigation.divider' },
            branding: { logo: { mediaId: 'acquisition-flow-mark' }, label: 'ankhorage/flow' },
            sidebarBackground: { mediaId: 'acquisition-sidebar-wave' },
            interaction: {
              selected: { themeRole: 'navigation.selected' },
              hover: { themeRole: 'navigation.hover' },
              pressed: { themeRole: 'navigation.pressed' },
              disabled: { themeRole: 'navigation.disabled' },
              focus: { themeRole: 'navigation.focus' },
            },
          },
          initialRouteName: 'acquisition',
          routes: [
            {
              name: 'acquisition',
              path: '/',
              label: 'Companies',
              icon: { name: 'business' },
              screenId: 'acquisition',
            },
            {
              name: 'acquisition-list',
              path: '/list',
              label: 'Acquisition list',
              icon: { name: 'list' },
              screenId: 'acquisition-list',
            },
          ],
        },
      },
    ],
  },
  screens: {
    'sign-in': {
      id: 'sign-in',
      name: 'Sign in',
      title: 'Sign in',
      description: 'Sign in to Acquisition. Accounts are created by an administrator.',
      root: {
        id: 'sign-in-root',
        type: 'Screen',
        props: { width: 'default', scroll: true },
        children: [
          createHeadingNode('sign-in-title', 'Sign in', 1),
          {
            id: 'sign-in-form',
            type: 'SignInForm',
            props: {
              identifiers: ['email'],
              identifierLabel: 'Email',
              secretLabel: 'Password',
              submitLabel: 'Sign in',
            },
          },
        ],
      },
    },
    acquisition: {
      id: 'acquisition',
      name: 'Zefix search',
      title: 'Acquisition',
      description: 'Live Zefix company discovery; add results to the persisted Acquisition list.',
      dataLoaders: [{ capability: 'api.zefix.legal-form.list', result: ZEFIX_LEGAL_FORMS_RESULT }],
      root: {
        id: 'acquisition-root',
        type: 'Screen',
        props: { width: 'wide', scroll: false },
        children: [
          {
            id: 'acquisition-app-bar',
            type: 'AppBar',
            slots: {
              branding: [createHeadingNode('acquisition-app-bar-brand', 'Ankhorage Flow', 2)],
              actions: [createAcquisitionSignOutNode('acquisition-sign-out')],
            },
          },
          {
            id: 'acquisition-header',
            type: 'View',
            props: { p: 'm', gap: 's', accessibilityLabel: 'Company discovery controls' },
            children: [
              {
                id: 'acquisition-title-row',
                type: 'View',
                props: { direction: 'row', align: 'center', gap: 'm' },
                children: [
                  {
                    id: 'acquisition-mark',
                    type: 'Icon',
                    props: {
                      source: { mediaId: 'acquisition-target' },
                      accessibilityLabel: 'Acquisition',
                      color: 'primary',
                      size: 40,
                    },
                  },
                  {
                    id: 'acquisition-heading',
                    type: 'View',
                    props: { flex: 1, gap: 'xxs' },
                    children: [
                      createHeadingNode('acquisition-title', 'Acquisition', 1),
                      createTextNode(
                        'acquisition-lead',
                        'Find companies in Zefix and add them to your Acquisition list.',
                        'lead',
                      ),
                    ],
                  },
                ],
              },
              {
                id: 'company-filter-bar',
                type: 'Card',
                props: { compact: true },
                children: [
                  {
                    id: 'company-search-controls',
                    type: 'View',
                    props: { direction: 'row', wrap: 'wrap', gap: 's' },
                    children: [
                      {
                        id: 'search-mode',
                        type: 'Select',
                        props: {
                          label: 'Search by',
                          options: [
                            { value: 'name', label: 'Company name' },
                            { value: 'uid', label: 'UID' },
                          ],
                        },
                      },
                      {
                        id: 'company-search',
                        type: 'SearchInput',
                        props: {
                          value: '',
                          placeholder: 'Enter a company name or UID',
                          clearable: true,
                        },
                      },
                      {
                        id: 'company-search-submit',
                        type: 'Button',
                        props: { children: 'Search', variant: 'solid' },
                      },
                    ],
                  },
                  {
                    id: 'company-filters',
                    type: 'View',
                    props: {
                      direction: 'row',
                      wrap: 'wrap',
                      gap: 's',
                      accessibilityLabel: 'Company filters',
                    },
                    children: [
                      {
                        id: 'filter-canton',
                        type: 'Select',
                        props: {
                          label: 'Canton',
                          options: [
                            { value: '', label: 'All cantons' },
                            ...'AG AI AR BE BL BS FR GE GL GR JU LU NE NW OW SG SH SO SZ TG TI UR VD VS ZG ZH'
                              .split(' ')
                              .map((value) => ({ value, label: value })),
                          ],
                        },
                      },
                      {
                        id: 'filter-legal-form',
                        type: 'Select',
                        props: {
                          label: 'Legal form',
                          placeholder: 'All legal forms',
                          searchable: true,
                          options: [],
                        },
                      },
                      {
                        id: 'filter-legal-form-clear',
                        type: 'Button',
                        props: { children: 'Clear legal form', variant: 'ghost' },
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
                    ],
                  },
                ],
              },
              {
                id: 'lindas-discovery-controls',
                type: 'View',
                props: { gap: 's', accessibilityLabel: 'LINDAS company discovery controls' },
                children: [
                  createHeadingNode('lindas-discovery-title', 'Discover by location', 2),
                  createTextNode(
                    'lindas-discovery-lead',
                    'Browse active companies by verified Federal Statistical Office canton or municipality identifier. A company name is not required.',
                    'bodySmall',
                  ),
                  {
                    id: 'lindas-discovery-inputs',
                    type: 'View',
                    props: { direction: 'row', wrap: 'wrap', gap: 's' },
                    children: [
                      {
                        id: 'lindas-canton',
                        type: 'Select',
                        props: {
                          label: 'Canton (FSO)',
                          options: [
                            { value: '1', label: 'Zurich (FSO 1)' },
                            { value: '2', label: 'Bern (FSO 2)' },
                            { value: '3', label: 'Lucerne (FSO 3)' },
                            { value: '4', label: 'Uri (FSO 4)' },
                            { value: '5', label: 'Schwyz (FSO 5)' },
                            { value: '6', label: 'Obwalden (FSO 6)' },
                            { value: '7', label: 'Nidwalden (FSO 7)' },
                            { value: '8', label: 'Glarus (FSO 8)' },
                            { value: '9', label: 'Zug (FSO 9)' },
                            { value: '10', label: 'Fribourg (FSO 10)' },
                            { value: '11', label: 'Solothurn (FSO 11)' },
                            { value: '12', label: 'Basel-Stadt (FSO 12)' },
                            { value: '13', label: 'Basel-Landschaft (FSO 13)' },
                            { value: '14', label: 'Schaffhausen (FSO 14)' },
                            { value: '15', label: 'Appenzell Ausserrhoden (FSO 15)' },
                            { value: '16', label: 'Appenzell Innerrhoden (FSO 16)' },
                            { value: '17', label: 'St. Gallen (FSO 17)' },
                            { value: '18', label: 'Graubünden (FSO 18)' },
                            { value: '19', label: 'Aargau (FSO 19)' },
                            { value: '20', label: 'Thurgau (FSO 20)' },
                            { value: '21', label: 'Ticino (FSO 21)' },
                            { value: '22', label: 'Vaud (FSO 22)' },
                            { value: '23', label: 'Valais (FSO 23)' },
                            { value: '24', label: 'Neuchâtel (FSO 24)' },
                            { value: '25', label: 'Geneva (FSO 25)' },
                            { value: '26', label: 'Jura (FSO 26)' },
                          ],
                        },
                      },
                      {
                        id: 'lindas-municipality',
                        type: 'TextInput',
                        props: {
                          placeholder: 'Municipality FSO ID (optional)',
                          value: '',
                          accessibilityLabel: 'Municipality FSO ID',
                        },
                      },
                      {
                        id: 'lindas-page',
                        type: 'TextInput',
                        props: {
                          placeholder: 'Result offset (0, 25, 50, ...)',
                          value: '0',
                          accessibilityLabel: 'Result offset',
                        },
                      },
                      {
                        id: 'lindas-discover',
                        type: 'Button',
                        props: { children: 'Discover companies', variant: 'solid' },
                      },
                    ],
                  },
                ],
              },
            ],
          },
          {
            id: 'lindas-discovery-results-section',
            type: 'View',
            props: { p: 'm', gap: 's', accessibilityLabel: 'LINDAS company discovery results' },
            children: [
              {
                id: 'lindas-discovery-summary',
                type: 'View',
                props: { direction: 'row', justify: 'space-between', align: 'baseline' },
                children: [
                  createHeadingNode('lindas-discovery-heading', 'Location discovery results', 2),
                  createTextNode('lindas-discovery-count', '0', 'bodySmall'),
                ],
              },
              {
                id: 'lindas-discovery-results',
                type: 'DataTable',
                props: {
                  rows: [],
                  rowKey: 'uid',
                  density: 'compact',
                  emptyTitle: 'No companies found',
                  emptyDescription:
                    'Choose a canton or municipality and discover a supported page of LINDAS results.',
                  columns: [
                    {
                      id: 'name',
                      header: 'Company',
                      minWidth: 240,
                      cell: { kind: 'text', value: 'name', weight: 'bold' },
                    },
                    { id: 'uid', header: 'UID', accessor: 'uid', minWidth: 160 },
                    {
                      id: 'legalSeat',
                      header: 'Municipality',
                      accessor: 'legalSeat',
                      minWidth: 160,
                    },
                    { id: 'canton', header: 'Canton', accessor: 'canton', minWidth: 160 },
                  ],
                },
              },
            ],
          },
          {
            id: 'acquisition-master-detail',
            type: 'MasterDetail',
            props: { activePane: 'master', desktopMode: 'split', masterWidth: 30 },
            children: [
              {
                id: 'acquisition-master-pane',
                type: 'View',
                props: { flex: 1, p: 'm', accessibilityLabel: 'Company list' },
                children: [
                  {
                    id: 'acquisition-list-summary',
                    type: 'View',
                    props: { direction: 'row', justify: 'space-between', align: 'baseline' },
                    children: [
                      createHeadingNode('acquisition-list-heading', 'Zefix results', 2),
                      createTextNode('zefix-result-count', '0', 'bodySmall'),
                    ],
                  },
                  {
                    id: 'zefix-search-results',
                    type: 'DataTable',
                    props: {
                      rows: [],
                      rowKey: 'uid',
                      density: 'compact',
                      emptyTitle: 'No companies found',
                      emptyDescription:
                        'Search by company name or UID to view available Zefix results.',
                      columns: [
                        {
                          id: 'name',
                          header: 'Company',
                          minWidth: 240,
                          cell: { kind: 'text', value: 'name', weight: 'bold' },
                        },
                        { id: 'uid', header: 'UID', accessor: 'uid', minWidth: 160 },
                        {
                          id: 'legalSeat',
                          header: 'Legal seat',
                          accessor: 'legalSeat',
                          minWidth: 160,
                        },
                        { id: 'status', header: 'Status', accessor: 'status', minWidth: 100 },
                      ],
                    },
                  },
                ],
              },
              {
                id: 'acquisition-detail-pane',
                type: 'View',
                props: { flex: 1, p: 'm', accessibilityLabel: 'Selected company detail' },
                children: [
                  {
                    id: 'company-back',
                    type: 'Button',
                    props: { children: 'Back to companies', variant: 'ghost' },
                  },
                  ...companyDetailNodes(),
                ],
              },
            ],
          },
        ],
      },
    },
    'acquisition-list': acquisitionList.screen,
  },
  dataBindings: { ...bindings, ...acquisitionList.bindings },
} satisfies AppManifest;
