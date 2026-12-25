import type {
  BindingCondition,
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

/** Result slots that retain confirmed operation results for the Acquisition List screen. */
const SLOT = {
  companies: 'acquisition.list.companies',
  company: 'acquisition.list.company',
  contacts: 'acquisition.list.contacts',
  activities: 'acquisition.list.activities',
  write: 'acquisition.list.write',
} as const;

/** The data capabilities declared by the internal Acquisition database API. */
const OPERATION = {
  companyList: 'api.acquisition.company.list',
  companyCreate: 'api.acquisition.company.create',
  companyGet: 'api.acquisition.company.get',
  companyUpdate: 'api.acquisition.company.update',
  companyDelete: 'api.acquisition.company.delete',
  contactList: 'api.acquisition.contact.list',
  contactCreate: 'api.acquisition.contact.create',
  activityList: 'api.acquisition.activity.list',
  activityCreate: 'api.acquisition.activity.create',
} as const;

/** Statuses a company can hold while it moves through the acquisition workflow. */
const COMPANY_STATUS_OPTIONS = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'follow-up', label: 'Follow-up' },
  { value: 'interested', label: 'Interested' },
  { value: 'not-interested', label: 'Not interested' },
] as const;

/** Conversation outcomes a user can record after contacting a company. */
const CALL_OUTCOME_OPTIONS = [
  { value: 'not-reached', label: 'Not reached' },
  { value: 'interested', label: 'Interested' },
  { value: 'follow-up', label: 'Follow-up' },
  { value: 'no-need', label: 'No need' },
] as const;

/** Activity kinds a user can log against a company. */
const ACTIVITY_KIND_OPTIONS = [
  { value: 'call', label: 'Call' },
  { value: 'email', label: 'Email' },
  { value: 'meeting', label: 'Meeting' },
  { value: 'note', label: 'Note' },
] as const;

/*** Create a literal binding expression. */
function literal(value: BindingValue): BindingExpression {
  return { kind: 'literal', value };
}

/*** Read one Runtime session value below the Acquisition List state namespace. */
function listState(path: string): BindingExpression {
  return { capability: 'state.acquisition', path: `list.${path}` };
}

/*** Read one session value, using a literal when it is unset. */
function listStateOr(path: string, fallback: string): BindingExpression {
  return { kind: 'fallback', value: listState(path), fallback: literal(fallback) };
}

/*** Read one field of the persisted record that the last confirmed get operation returned. */
function recordField(field: string): BindingExpression {
  return { capability: OPERATION.companyGet, result: SLOT.company, path: `data.${field}` };
}

/*** Read one field of a repeated item. */
function itemField(alias: string, field: string): BindingExpression {
  return { capability: `context.${alias}`, path: field };
}

/*** Resolve whether the repeated company is the one stored as the active company UID. */
function isActiveCompany(alias: string): BindingExpression {
  return {
    kind: 'lookup',
    source: {
      kind: 'transform',
      value: {
        kind: 'filter',
        source: { kind: 'array', items: [{ capability: `context.${alias}` }] },
        rules: [{ path: 'uid', value: listState('activeUid') }],
      },
      transforms: ['length'],
    },
    cases: [{ key: 1, value: literal('primary') }],
    fallback: literal('border'),
  };
}

/*** Resolve a stored value as trimmed text; an unset value reads as empty. */
function storedText(value: BindingExpression): BindingExpression {
  return {
    kind: 'transform',
    value: { kind: 'fallback', value, fallback: literal('') },
    transforms: ['trim'],
  };
}

/*** Bind a Link to a stored value, prefixed by an optional URL scheme; a blank value yields no active link. */
function linkBinding(id: string, value: BindingExpression, scheme = ''): ComponentDataBinding {
  const stored = storedText(value);
  return {
    componentId: id,
    componentType: 'Link',
    props: {
      href: {
        value: {
          kind: 'lookup',
          source: stored,
          cases: [{ key: '', value: literal('') }],
          fallback: scheme === '' ? stored : { kind: 'string', parts: [literal(scheme), stored] },
        },
      },
      disabled: {
        value: {
          kind: 'lookup',
          source: stored,
          cases: [{ key: '', value: literal(true) }],
          fallback: literal(false),
        },
      },
    },
  };
}

/*** Bind a text node to an expression with a visible fallback. */
function textBinding(
  componentId: string,
  componentType: 'Heading' | 'Text',
  value: BindingExpression,
): ComponentDataBinding {
  return { componentId, componentType, props: { text: { value } } };
}

/*** Create a session-state write event binding. */
function setState(
  path: string,
  value: BindingExpression,
  when?: EventBinding['when'],
): EventBinding {
  return {
    target: {
      capability: 'state.set',
      input: { path: literal(`acquisition.list.${path}`), value },
    },
    ...(when === undefined ? {} : { when }),
  };
}

/*** Create a session-state delete event binding. */
function deleteState(path: string, when?: EventBinding['when']): EventBinding {
  return {
    target: { capability: 'state.delete', input: { path: literal(`acquisition.list.${path}`) } },
    ...(when === undefined ? {} : { when }),
  };
}

/*** Create an object expression from named field expressions; unresolved fields are omitted. */
function fields(entries: Readonly<Record<string, BindingExpression>>): BindingExpression {
  return { kind: 'object', fields: entries };
}

/*** Create a capability invocation event binding that retains its confirmed result in a slot. */
function invoke(
  capability: `${string}.${string}`,
  input: Record<string, BindingExpression>,
  result: string,
): EventBinding {
  return { target: { capability, input, result } };
}

/*** Condition that holds only when a confirmed result slot exists. */
function confirmed(capability: `${string}.${string}`, result: string): BindingCondition {
  return { source: { capability, result }, operator: 'exists' };
}

/*** Condition that holds when an operation produced no confirmed result. */
function unconfirmed(capability: `${string}.${string}`, result: string): BindingCondition {
  return { source: { capability, result }, operator: 'notExists' };
}

/*** Reload the persisted Acquisition List rows, ordered by company name. */
function reloadCompanies(): EventBinding {
  return invoke(
    OPERATION.companyList,
    { query: fields({ sort: literal('name') }) },
    SLOT.companies,
  );
}

/*** Reload the persisted record of the active company. */
function reloadCompany(): EventBinding {
  return invoke(
    OPERATION.companyGet,
    { params: fields({ id: listState('activeUid') }) },
    SLOT.company,
  );
}

/*** Reload the contact persons of the active company. */
function reloadContacts(uid: BindingExpression): EventBinding {
  return invoke(
    OPERATION.contactList,
    { query: fields({ 'filter[company_uid]': uid }) },
    SLOT.contacts,
  );
}

/*** Reload the active company's activities, newest first. */
function reloadActivities(uid: BindingExpression): EventBinding {
  return invoke(
    OPERATION.activityList,
    { query: fields({ 'filter[company_uid]': uid, sort: literal('-occurred_on') }) },
    SLOT.activities,
  );
}

/*** Build the save-status sequence whose final state derives only from the confirmed operation result. */
function confirmedWrite(args: {
  readonly statusPath: string;
  readonly capability: `${string}.${string}`;
  readonly input: Record<string, BindingExpression>;
  readonly onConfirmed: readonly EventBinding[];
}): readonly EventBinding[] {
  const result = `${SLOT.write}.${args.statusPath}`;
  const status = `status.${args.statusPath}`;
  return [
    setState(status, literal('saving')),
    invoke(args.capability, args.input, result),
    setState(status, literal('saved'), confirmed(args.capability, result)),
    setState(status, literal('failed'), unconfirmed(args.capability, result)),
    ...args.onConfirmed.map((binding) => ({
      ...binding,
      when: confirmed(args.capability, result),
    })),
  ];
}

/*** Bind a status text to the state written only from a confirmed operation result. */
function statusBinding(
  id: string,
  statusPath: string,
  saved: string,
  failed = 'Not saved. Please try again.',
): ComponentDataBinding {
  return textBinding(id, 'Text', {
    kind: 'lookup',
    source: listState(`status.${statusPath}`),
    cases: [
      { key: 'saving', value: literal('Saving…') },
      { key: 'saved', value: literal(saved) },
      { key: 'failed', value: literal(failed) },
    ],
    fallback: literal(''),
  });
}

/*** Disable an action until every named draft holds a non-blank value. */
function disabledUnlessFilled(...drafts: readonly string[]): BindingExpression {
  return drafts.reduceRight<BindingExpression>(
    (rest, draft) => ({
      kind: 'lookup',
      source: {
        kind: 'transform',
        value: listStateOr(draft, ''),
        transforms: ['trim', 'length'],
      },
      cases: [{ key: 0, value: literal(true) }],
      fallback: rest,
    }),
    literal(false),
  );
}

/*** Bind a text input to one draft value and write each change back to that draft. */
function draftInput(id: string, draftPath: string, persisted?: string): ComponentDataBinding {
  return {
    componentId: id,
    componentType: 'TextInput',
    props: {
      value: {
        value:
          persisted === undefined
            ? listStateOr(draftPath, '')
            : {
                kind: 'fallback',
                value: listState(draftPath),
                fallback: {
                  kind: 'fallback',
                  value: recordField(persisted),
                  fallback: literal(''),
                },
              },
      },
    },
    events: {
      changeText: [
        setState(draftPath, { capability: 'textInput.changeText', path: 'payload.value' }),
        ...(persisted === undefined ? [] : [setState('dirty', literal(true))]),
      ],
    },
  };
}

/*** Bind a choice component to one draft value, falling back to the persisted value. */
function draftChoice(
  id: string,
  type: 'DatePicker' | 'RadioGroup' | 'Select',
  draftPath: string,
  eventCapability: `${string}.${string}`,
  persisted?: string,
  fallback = '',
): ComponentDataBinding {
  const resting: BindingExpression =
    persisted === undefined
      ? literal(fallback)
      : { kind: 'fallback', value: recordField(persisted), fallback: literal(fallback) };
  return {
    componentId: id,
    componentType: type,
    props: {
      value: { value: { kind: 'fallback', value: listState(draftPath), fallback: resting } },
    },
    events: {
      valueChange: [
        setState(draftPath, { capability: eventCapability, path: 'payload.value' }),
        ...(persisted === undefined ? [] : [setState('dirty', literal(true))]),
      ],
    },
  };
}

/*** Create a text input node. */
function input(id: string, placeholder: string, multiline = false): UiNode {
  return {
    id,
    type: 'TextInput',
    props: { placeholder, value: '', accessibilityLabel: placeholder, multiline },
  };
}

/*** Create a repeated, read-only list of persisted records with an explicit empty state. */
function recordList(
  id: string,
  label: string,
  slot: string,
  capability: `${string}.${string}`,
  itemAlias: string,
  empty: string,
  template: UiNode,
): UiNode {
  return {
    id,
    type: 'View',
    props: { gap: 's', accessibilityLabel: label },
    repeat: {
      source: { capability, result: slot, path: 'data' },
      itemAlias,
      empty: [createTextNode(`${id}-empty`, empty, 'bodySmall')],
    },
    children: [template],
  };
}

/*** Bind one text node inside a repeated record to a field of its item. */
function itemText(id: string, alias: string, field: string, fallback = ''): ComponentDataBinding {
  return textBinding(id, 'Text', {
    kind: 'fallback',
    value: itemField(alias, field),
    fallback: literal(fallback),
  });
}

/*** Build the contact persons card: confirmed list plus an append-only create form. */
function contactsCard(): UiNode {
  return {
    id: 'list-contacts',
    type: 'Card',
    props: { title: 'Contacts', description: 'People to reach at this company.' },
    children: [
      recordList(
        'list-contact-items',
        'Contact persons',
        SLOT.contacts,
        OPERATION.contactList,
        'contact',
        'No contact persons yet.',
        {
          id: 'list-contact-item',
          type: 'View',
          props: { gap: 'xs' },
          children: [
            { id: 'list-contact-name', type: 'Text', props: { text: '', weight: 'bold' } },
            createTextNode('list-contact-role', '', 'bodySmall'),
            createTextNode('list-contact-email', '', 'bodySmall'),
            createTextNode('list-contact-phone', '', 'bodySmall'),
            {
              id: 'list-contact-actions',
              type: 'View',
              props: { direction: 'row', wrap: 'wrap', gap: 's' },
              children: [
                { id: 'list-contact-call', type: 'Link', props: { children: 'Call', href: '' } },
                { id: 'list-contact-mail', type: 'Link', props: { children: 'Email', href: '' } },
              ],
            },
          ],
        },
      ),
      {
        id: 'list-contact-form',
        type: 'View',
        props: { gap: 's', accessibilityLabel: 'Add contact person' },
        children: [
          input('list-contact-name-input', 'Contact name'),
          input('list-contact-role-input', 'Role'),
          input('list-contact-email-input', 'Email address'),
          input('list-contact-phone-input', 'Phone number'),
          {
            id: 'list-contact-add',
            type: 'Button',
            props: { children: 'Add contact', variant: 'outline' },
          },
          createTextNode('list-contact-status', '', 'bodySmall'),
        ],
      },
    ],
  };
}

/*** Build the chronological activity card: confirmed list plus an append-only log form. */
function activitiesCard(): UiNode {
  return {
    id: 'list-activities',
    type: 'Card',
    props: { title: 'History', description: 'Chronological log, newest first.' },
    children: [
      { id: 'list-activity-timeline', type: 'Timeline', props: { items: [], compact: true } },
      {
        id: 'list-activity-form',
        type: 'View',
        props: { gap: 's', accessibilityLabel: 'Log activity' },
        children: [
          {
            id: 'list-activity-kind-select',
            type: 'Select',
            props: { label: 'Kind', options: ACTIVITY_KIND_OPTIONS },
          },
          { id: 'list-activity-date-picker', type: 'DatePicker', props: { label: 'Date' } },
          input('list-activity-summary-input', 'What happened?'),
          {
            id: 'list-activity-add',
            type: 'Button',
            props: { children: 'Log activity', variant: 'outline' },
          },
          createTextNode('list-activity-status', '', 'bodySmall'),
        ],
      },
    ],
  };
}

/*** Build the persisted company workflow card: status, follow-up, outcome, website and notes. */
function workflowCard(): UiNode {
  return {
    id: 'list-workflow',
    type: 'Card',
    props: {
      title: 'Next step',
      description: 'Status, follow-up, conversation outcome and notes.',
    },
    children: [
      {
        id: 'list-status-select',
        type: 'Select',
        props: { label: 'Status', options: COMPANY_STATUS_OPTIONS },
      },
      { id: 'list-follow-up-date', type: 'DatePicker', props: { label: 'Follow-up date' } },
      {
        id: 'list-call-outcome',
        type: 'RadioGroup',
        props: {
          orientation: 'horizontal',
          presentation: 'card',
          options: CALL_OUTCOME_OPTIONS,
        },
      },
      input('list-website-input', 'Company website'),
      input('list-notes-input', 'Notes', true),
      {
        id: 'list-save',
        type: 'Button',
        props: { children: 'Save changes', variant: 'solid' },
      },
      createTextNode('list-save-status', '', 'bodySmall'),
    ],
  };
}

/*** Build the detail pane for the persisted company that is active in the Acquisition List. */
function detailPane(): UiNode {
  return {
    id: 'list-detail-pane',
    type: 'View',
    props: { flex: 1, p: 'm', gap: 'm', accessibilityLabel: 'Acquisition company detail' },
    children: [
      { id: 'list-back', type: 'Button', props: { children: 'Back to list', variant: 'ghost' } },
      createHeadingNode('list-company-title', 'Select a company', 2),
      createTextNode(
        'list-company-uid',
        'Select a company from the Acquisition list.',
        'bodySmall',
      ),
      {
        id: 'list-company-overview',
        type: 'Card',
        props: { title: 'Overview', description: 'Persisted company master data.' },
        children: [
          {
            id: 'list-company-mark',
            type: 'Image',
            props: {
              source: { mediaId: 'company-placeholder' },
              alt: 'Neutral company placeholder',
              width: 48,
              height: 48,
              radius: 'm',
            },
          },
          createTextNode('list-company-name', '', 'body'),
          createTextNode('list-company-seat', '', 'bodySmall'),
          createTextNode('list-company-legal-form', '', 'bodySmall'),
        ],
      },
      {
        id: 'list-company-actions',
        type: 'View',
        props: { direction: 'row', wrap: 'wrap', gap: 's', accessibilityLabel: 'Company actions' },
        children: [
          { id: 'list-website-link', type: 'Link', props: { children: 'Website', href: '' } },
          {
            id: 'list-remove',
            type: 'Button',
            props: { children: 'Remove from list', variant: 'outline' },
          },
          createTextNode('list-remove-status', '', 'bodySmall'),
        ],
      },
      workflowCard(),
      contactsCard(),
      activitiesCard(),
    ],
  };
}

/*** Build one persisted company row: neutral image, name, UID, status, follow-up and website. */
function companyRow(): UiNode {
  return {
    id: 'list-company-row',
    type: 'View',
    props: {
      direction: 'row',
      align: 'center',
      gap: 'm',
      wrap: 'wrap',
      p: 's',
      borderWidth: 2,
      borderColor: 'border',
    },
    children: [
      {
        id: 'list-company-row-open',
        type: 'Pressable',
        props: { accessibilityLabel: 'Open company' },
        children: [
          {
            id: 'list-company-row-main',
            type: 'View',
            props: { direction: 'row', align: 'center', gap: 's' },
            children: [
              {
                id: 'list-company-row-mark',
                type: 'Image',
                props: {
                  source: { mediaId: 'company-placeholder' },
                  alt: 'Neutral company placeholder',
                  width: 32,
                  height: 32,
                  radius: 's',
                },
              },
              {
                id: 'list-company-row-text',
                type: 'View',
                props: { gap: 'xxs' },
                children: [
                  {
                    id: 'list-company-row-name',
                    type: 'Text',
                    props: { text: '', weight: 'bold' },
                  },
                  createTextNode('list-company-row-uid', '', 'bodySmall'),
                ],
              },
            ],
          },
        ],
      },
      createTextNode('list-company-row-status', '', 'bodySmall'),
      createTextNode('list-company-row-follow-up', '', 'bodySmall'),
      { id: 'list-company-row-website', type: 'Link', props: { children: 'Website', href: '' } },
    ],
  };
}

/*** Build the master pane listing the persisted Acquisition List, separate from Zefix search results. */
function masterPane(): UiNode {
  return {
    id: 'list-master-pane',
    type: 'View',
    props: { flex: 1, p: 'm', accessibilityLabel: 'Acquisition list' },
    children: [
      {
        id: 'list-summary',
        type: 'View',
        props: { direction: 'row', justify: 'space-between', align: 'baseline' },
        children: [
          createHeadingNode('list-heading', 'Acquisition list', 2),
          createTextNode('list-count', '0', 'bodySmall'),
        ],
      },
      {
        id: 'list-companies',
        type: 'View',
        props: { gap: 's', accessibilityLabel: 'Companies on the Acquisition list' },
        repeat: {
          source: { capability: OPERATION.companyList, result: SLOT.companies, path: 'data' },
          itemAlias: 'company',
          keyPath: 'uid',
          empty: [
            createHeadingNode('list-companies-empty-title', 'No companies on the list', 3),
            createTextNode(
              'list-companies-empty',
              'Add a company from the Zefix search to start tracking it.',
              'bodySmall',
            ),
          ],
        },
        children: [companyRow()],
      },
    ],
  };
}

/*** Resolve the saved Acquisition List rows from the last confirmed list operation. */
function listRows(): BindingExpression {
  return { capability: OPERATION.companyList, result: SLOT.companies, path: 'data' };
}

/*** Create the Acquisition List screen. */
function createScreen(): ScreenSpec {
  return {
    id: 'acquisition-list',
    name: 'Acquisition list',
    title: 'Acquisition list',
    description:
      'Manage the persisted companies you are acquiring, separate from Zefix search results.',
    dataLoaders: [
      {
        capability: OPERATION.companyList,
        input: { query: fields({ sort: literal('name') }) },
        result: SLOT.companies,
      },
    ],
    root: {
      id: 'acquisition-list-root',
      type: 'Screen',
      props: { width: 'wide', scroll: false },
      children: [
        {
          id: 'acquisition-list-app-bar',
          type: 'AppBar',
          slots: {
            branding: [createHeadingNode('acquisition-list-app-bar-brand', 'Ankhorage Flow', 2)],
          },
        },
        {
          id: 'acquisition-list-master-detail',
          type: 'MasterDetail',
          props: { activePane: 'master', desktopMode: 'split', masterWidth: 30 },
          children: [masterPane(), detailPane()],
        },
      ],
    },
  };
}

/*** Create the bindings of the list, selection and persisted company workflow. */
function createCompanyBindings(): ComponentDataBindingRegistry {
  const rowId: BindingExpression = itemField('company', 'uid');
  const clearSession = [
    deleteState('draft'),
    deleteState('dirty'),
    deleteState('contactDraft'),
    deleteState('activityDraft'),
    deleteState('status'),
  ];

  return {
    'list-count': textBinding('list-count', 'Text', {
      kind: 'fallback',
      value: { kind: 'transform', value: listRows(), transforms: ['length'] },
      fallback: literal('0'),
    }),
    'list-company-row': {
      componentId: 'list-company-row',
      componentType: 'View',
      props: { borderColor: { value: isActiveCompany('company') } },
    },
    'list-company-row-open': {
      componentId: 'list-company-row-open',
      componentType: 'Pressable',
      events: {
        press: [
          setState('activeUid', rowId),
          ...clearSession,
          invoke(OPERATION.companyGet, { params: fields({ id: rowId }) }, SLOT.company),
          reloadContacts(rowId),
          reloadActivities(rowId),
          setState('activePane', literal('detail')),
        ],
      },
    },
    'list-company-row-name': itemText('list-company-row-name', 'company', 'name'),
    'list-company-row-uid': itemText('list-company-row-uid', 'company', 'uid'),
    'list-company-row-status': itemText('list-company-row-status', 'company', 'status'),
    'list-company-row-follow-up': itemText(
      'list-company-row-follow-up',
      'company',
      'follow_up_date',
    ),
    'list-company-row-website': linkBinding(
      'list-company-row-website',
      itemField('company', 'website'),
    ),
    'acquisition-list-master-detail': {
      componentId: 'acquisition-list-master-detail',
      componentType: 'MasterDetail',
      props: { activePane: { value: listStateOr('activePane', 'master') } },
    },
    'list-back': {
      componentId: 'list-back',
      componentType: 'Button',
      events: { press: [setState('activePane', literal('master'))] },
    },
    'list-company-title': textBinding('list-company-title', 'Heading', {
      kind: 'fallback',
      value: recordField('name'),
      fallback: literal('Select a company'),
    }),
    'list-company-uid': textBinding('list-company-uid', 'Text', {
      kind: 'fallback',
      value: recordField('uid'),
      fallback: literal('Select a company from the Acquisition list.'),
    }),
    'list-company-name': textBinding('list-company-name', 'Text', {
      kind: 'fallback',
      value: recordField('name'),
      fallback: literal('Company name unavailable.'),
    }),
    'list-company-seat': textBinding('list-company-seat', 'Text', {
      kind: 'fallback',
      value: recordField('legal_seat'),
      fallback: literal('Legal seat unavailable.'),
    }),
    'list-company-legal-form': textBinding('list-company-legal-form', 'Text', {
      kind: 'fallback',
      value: recordField('legal_form'),
      fallback: literal('Legal form unavailable.'),
    }),
    'list-website-link': linkBinding('list-website-link', recordField('website')),
    'list-status-select': draftChoice(
      'list-status-select',
      'Select',
      'draft.status',
      'select.valueChange',
      'status',
      'new',
    ),
    'list-follow-up-date': draftChoice(
      'list-follow-up-date',
      'DatePicker',
      'draft.followUpDate',
      'datePicker.valueChange',
      'follow_up_date',
    ),
    'list-call-outcome': draftChoice(
      'list-call-outcome',
      'RadioGroup',
      'draft.callOutcome',
      'radioGroup.valueChange',
      'call_outcome',
    ),
    'list-website-input': draftInput('list-website-input', 'draft.website', 'website'),
    'list-notes-input': draftInput('list-notes-input', 'draft.notes', 'notes'),
    'list-save': {
      componentId: 'list-save',
      componentType: 'Button',
      props: {
        disabled: {
          value: {
            kind: 'lookup',
            source: listState('dirty'),
            cases: [{ key: true, value: literal(false) }],
            fallback: literal(true),
          },
        },
      },
      events: {
        press: confirmedWrite({
          statusPath: 'company',
          capability: OPERATION.companyUpdate,
          input: {
            params: fields({ id: listState('activeUid') }),
            body: fields({
              status: listState('draft.status'),
              follow_up_date: listState('draft.followUpDate'),
              call_outcome: listState('draft.callOutcome'),
              website: listState('draft.website'),
              notes: listState('draft.notes'),
            }),
          },
          onConfirmed: [
            reloadCompany(),
            reloadCompanies(),
            deleteState('draft'),
            deleteState('dirty'),
          ],
        }),
      },
    },
    'list-save-status': statusBinding('list-save-status', 'company', 'Saved.'),
    'list-remove': {
      componentId: 'list-remove',
      componentType: 'Button',
      events: {
        press: confirmedWrite({
          statusPath: 'remove',
          capability: OPERATION.companyDelete,
          input: { params: fields({ id: listState('activeUid') }) },
          onConfirmed: [
            reloadCompanies(),
            deleteState('activeUid'),
            deleteState('draft'),
            deleteState('dirty'),
            setState('activePane', literal('master')),
          ],
        }),
      },
    },
    'list-remove-status': statusBinding('list-remove-status', 'remove', 'Removed from the list.'),
  };
}

/*** Create the bindings of the contact persons and activity history. */
function createRecordBindings(): ComponentDataBindingRegistry {
  return {
    'list-contact-name': itemText('list-contact-name', 'contact', 'name'),
    'list-contact-role': itemText('list-contact-role', 'contact', 'role'),
    'list-contact-email': itemText('list-contact-email', 'contact', 'email'),
    'list-contact-phone': itemText('list-contact-phone', 'contact', 'phone'),
    'list-contact-call': linkBinding('list-contact-call', itemField('contact', 'phone'), 'tel:'),
    'list-contact-mail': linkBinding('list-contact-mail', itemField('contact', 'email'), 'mailto:'),
    'list-contact-name-input': draftInput('list-contact-name-input', 'contactDraft.name'),
    'list-contact-role-input': draftInput('list-contact-role-input', 'contactDraft.role'),
    'list-contact-email-input': draftInput('list-contact-email-input', 'contactDraft.email'),
    'list-contact-phone-input': draftInput('list-contact-phone-input', 'contactDraft.phone'),
    'list-contact-add': {
      componentId: 'list-contact-add',
      componentType: 'Button',
      props: { disabled: { value: disabledUnlessFilled('contactDraft.name') } },
      events: {
        press: confirmedWrite({
          statusPath: 'contact',
          capability: OPERATION.contactCreate,
          input: {
            body: fields({
              company_uid: listState('activeUid'),
              name: listState('contactDraft.name'),
              role: listState('contactDraft.role'),
              email: listState('contactDraft.email'),
              phone: listState('contactDraft.phone'),
            }),
          },
          onConfirmed: [reloadContacts(listState('activeUid')), deleteState('contactDraft')],
        }),
      },
    },
    'list-contact-status': statusBinding('list-contact-status', 'contact', 'Contact added.'),
    'list-activity-timeline': {
      componentId: 'list-activity-timeline',
      componentType: 'Timeline',
      props: {
        items: {
          value: {
            kind: 'fallback',
            value: {
              kind: 'project',
              source: { capability: OPERATION.activityList, result: SLOT.activities, path: 'data' },
              fields: {
                id: 'occurred_on',
                title: 'summary',
                description: 'kind',
                meta: 'occurred_on',
              },
            },
            fallback: literal([]),
          },
        },
      },
    },
    'list-activity-kind-select': draftChoice(
      'list-activity-kind-select',
      'Select',
      'activityDraft.kind',
      'select.valueChange',
      undefined,
      'call',
    ),
    'list-activity-date-picker': draftChoice(
      'list-activity-date-picker',
      'DatePicker',
      'activityDraft.occurredOn',
      'datePicker.valueChange',
    ),
    'list-activity-summary-input': draftInput(
      'list-activity-summary-input',
      'activityDraft.summary',
    ),
    'list-activity-add': {
      componentId: 'list-activity-add',
      componentType: 'Button',
      props: {
        disabled: {
          value: disabledUnlessFilled('activityDraft.summary', 'activityDraft.occurredOn'),
        },
      },
      events: {
        press: confirmedWrite({
          statusPath: 'activity',
          capability: OPERATION.activityCreate,
          input: {
            body: fields({
              company_uid: listState('activeUid'),
              kind: listStateOr('activityDraft.kind', 'call'),
              occurred_on: listState('activityDraft.occurredOn'),
              summary: listState('activityDraft.summary'),
            }),
          },
          onConfirmed: [reloadActivities(listState('activeUid')), deleteState('activityDraft')],
        }),
      },
    },
    'list-activity-status': statusBinding('list-activity-status', 'activity', 'Activity logged.'),
  };
}

/*** Create the bindings that add the active Zefix result to the persisted Acquisition List. */
function createZefixAddBindings(): ComponentDataBindingRegistry {
  const selected = (path: string): BindingExpression => ({
    capability: 'state.acquisition',
    path: `selectedCompany.${path}`,
  });
  return {
    'company-add-to-list': {
      componentId: 'company-add-to-list',
      componentType: 'Button',
      props: {
        disabled: {
          value: {
            kind: 'lookup',
            source: { kind: 'fallback', value: selected('uid'), fallback: literal('') },
            cases: [{ key: '', value: literal(true) }],
            fallback: literal(false),
          },
        },
      },
      events: {
        press: confirmedWrite({
          statusPath: 'add',
          capability: OPERATION.companyCreate,
          input: {
            body: fields({
              uid: selected('uid'),
              name: selected('name'),
              legal_seat: selected('legalSeat'),
              legal_form: {
                kind: 'transform',
                value: selected('legalForm.uid'),
                transforms: ['string'],
              },
            }),
          },
          onConfirmed: [reloadCompanies()],
        }),
      },
    },
    'company-add-status': statusBinding(
      'company-add-status',
      'add',
      'Added to the Acquisition list.',
      'Not saved. The company may already be on the list.',
    ),
  };
}

/*** Create the persisted Acquisition List screen and the declarative bindings that connect it to the Acquisition database operations. */
export default function createAcquisitionListScreen(): {
  readonly bindings: ComponentDataBindingRegistry;
  readonly screen: ScreenSpec;
} {
  return {
    bindings: {
      ...createCompanyBindings(),
      ...createRecordBindings(),
      ...createZefixAddBindings(),
    },
    screen: createScreen(),
  };
}
