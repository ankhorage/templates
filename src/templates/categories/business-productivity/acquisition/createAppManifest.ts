import {
  DEFAULT_AUTH_FLOW,
  type AppManifest,
  type BindingExpression,
  type ComponentDataBindingRegistry,
  type EventBinding,
  type UiNode,
} from '@ankhorage/contracts';
import type { InfraAuthSpec } from '@ankhorage/contracts/infra';
import { createZefixPublicRestApi } from '@ankhorage/data-sources';

/*** Create the provider-neutral sign-in and profile policy; every environment owns its own copy and there is no public sign-up. */
function createAcquisitionAuth() {
  return {
    provider: 'neon',
    scope: 'global',
    flow: {
      signInRoute: DEFAULT_AUTH_FLOW.signInRoute,
      signOutRoute: DEFAULT_AUTH_FLOW.signOutRoute,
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

/*** Create a semantic heading from a released manifest node. */
function heading(id: string, text: string, level: 1 | 2 | 3 = 2): UiNode {
  return { id, type: 'Heading', props: { text, level, size: `h${level}` } };
}

/*** Create body copy without adding a template-owned presentation primitive. */
function copy(id: string, text: string, variant: 'body' | 'bodySmall' | 'lead' = 'body'): UiNode {
  return { id, type: 'Text', props: { text, variant } };
}

/** Runtime result slot that retains the published Zefix legal-form list for the screen session. */
const ZEFIX_LEGAL_FORMS_RESULT = 'acquisition.zefix.legalForms';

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
    kind: 'project',
    source: { capability: 'api.zefix.legal-form.list', result: ZEFIX_LEGAL_FORMS_RESULT },
    fields: { value: 'uid', label: 'name.en' },
  };
}

/*** Read the selected legal-form UID, which stays undefined while no legal form is selected. */
function legalFormSelection(): BindingExpression {
  return { capability: 'state.acquisition', path: 'legalForm' };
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
    {
      target: {
        capability: 'state.delete',
        input: { path: { kind: 'literal', value: 'acquisition.selectedCompany' } },
      },
      when: {
        source: hasQueryForMode(mode),
        operator: 'neq',
        value: { kind: 'literal', value: 0 },
      },
    },
    {
      target: {
        capability: 'state.delete',
        input: { path: { kind: 'literal', value: 'acquisition.activeCompanyUid' } },
      },
      when: {
        source: hasQueryForMode(mode),
        operator: 'neq',
        value: { kind: 'literal', value: 0 },
      },
    },
    {
      target: {
        capability: 'state.set',
        input: {
          path: { kind: 'literal', value: 'acquisition.activePane' },
          value: { kind: 'literal', value: 'master' },
        },
      },
      when: {
        source: hasQueryForMode(mode),
        operator: 'neq',
        value: { kind: 'literal', value: 0 },
      },
    },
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
            heading('company-title', 'Select a company', 2),
            copy('company-uid', 'Select a Zefix result to view its UID.', 'bodySmall'),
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
              id: 'company-follow-up',
              type: 'Button',
              props: { children: 'Schedule follow-up', variant: 'outline' },
            },
          ],
        },
      ],
    },
    heading('company-overview', 'Overview', 2),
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
                copy('company-name-field', 'No company selected.'),
                copy('company-uid-field', 'UID unavailable.'),
                copy('company-location-field', 'Legal seat unavailable.'),
                copy('company-legal-form-field', 'Legal form unavailable.'),
                copy('company-status-field', 'Status unavailable.'),
              ],
            },
            {
              id: 'company-contacts',
              type: 'Card',
              props: {
                title: 'Contacts',
                description:
                  'Zefix company records do not provide company phone, email, or website contact data.',
              },
              children: [
                copy(
                  'company-contact-unavailable',
                  'Call, Email, and Website actions become available only when an owning contact source provides verified values.',
                  'bodySmall',
                ),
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
              id: 'company-history-card',
              type: 'Card',
              props: {
                title: 'History',
                description:
                  'No acquisition activity is provided by Zefix or persisted by this template.',
              },
              children: [
                {
                  id: 'company-history',
                  type: 'Timeline',
                  props: { items: [], compact: true },
                },
                copy('company-history-unavailable', 'No history available.', 'bodySmall'),
              ],
            },
            {
              id: 'company-next-step',
              type: 'Card',
              props: {
                title: 'Next Step',
                description: 'Prepare a follow-up and call result locally. Nothing is persisted.',
              },
              children: [
                {
                  id: 'company-follow-up-date',
                  type: 'DatePicker',
                  props: { label: 'Follow-up date', required: false },
                },
                {
                  id: 'company-call-result',
                  type: 'RadioGroup',
                  props: {
                    orientation: 'horizontal',
                    presentation: 'card',
                    options: [
                      { value: 'not-reached', label: 'Not reached' },
                      { value: 'interested', label: 'Interested' },
                      { value: 'follow-up', label: 'Follow-up' },
                      { value: 'no-need', label: 'No need' },
                    ],
                  },
                },
              ],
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

const bindings: ComponentDataBindingRegistry = {
  'sign-in-form': signInBinding,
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
  'company-name-field': createSelectedCompanyTextBinding(
    'company-name-field',
    'name',
    'No company selected.',
  ),
  'company-uid-field': createSelectedCompanyTextBinding(
    'company-uid-field',
    'uid',
    'UID unavailable.',
  ),
  'company-location-field': createSelectedCompanyTextBinding(
    'company-location-field',
    'legalSeat',
    'Legal seat unavailable.',
  ),
  'company-legal-form-field': createSelectedCompanyTextBinding(
    'company-legal-form-field',
    'legalForm.uid',
    'Legal form unavailable.',
  ),
  'company-status-field': createSelectedCompanyTextBinding(
    'company-status-field',
    'status',
    'Status unavailable.',
  ),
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
  'company-follow-up-date': {
    componentId: 'company-follow-up-date',
    componentType: 'DatePicker',
    events: {
      valueChange: [
        setSessionState('acquisition.followUpDate', 'datePicker.valueChange', 'payload.value'),
      ],
    },
  },
  'company-call-result': {
    componentId: 'company-call-result',
    componentType: 'RadioGroup',
    events: {
      valueChange: [
        setSessionState('acquisition.callResult', 'radioGroup.valueChange', 'payload.value'),
      ],
    },
  },
  'zefix-search-results': {
    componentId: 'zefix-search-results',
    componentType: 'DataTable',
    props: {
      rows: {
        value: zefixSearchRows(),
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
    events: {
      rowActivate: [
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
      ],
    },
  },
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
        database: neonDatabase('development'),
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
      },
    },
    modules: {},
    apis: {
      zefix: createZefixPublicRestApi(),
    },
  },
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
          heading('sign-in-title', 'Sign in', 1),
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
      name: 'Acquisition list',
      title: 'Acquisition',
      description: 'Live Zefix company discovery with a non-persistent acquisition workflow.',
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
              branding: [heading('acquisition-app-bar-brand', 'Ankhorage Flow', 2)],
            },
          },
          {
            id: 'acquisition-header',
            type: 'View',
            props: { p: 'm', gap: 's', accessibilityLabel: 'Company discovery controls' },
            children: [
              {
                id: 'acquisition-mark',
                type: 'Icon',
                props: {
                  source: { mediaId: 'acquisition-target' },
                  accessibilityLabel: 'Acquisition',
                },
              },
              heading('acquisition-title', 'Acquisition', 1),
              copy(
                'acquisition-lead',
                'Find companies and prepare non-persistent follow-up work.',
                'lead',
              ),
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
                      heading('acquisition-list-heading', 'Zefix results', 2),
                      copy('zefix-result-count', '0', 'bodySmall'),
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
  },
  dataBindings: bindings,
} satisfies AppManifest;
