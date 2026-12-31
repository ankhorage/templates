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
import createAcquisitionDetailAppBar from './createAcquisitionDetailAppBar.js';
import createAcquisitionDetailAppBarBindings from './createAcquisitionDetailAppBarBindings.js';
import createAcquisitionIconNode from './createAcquisitionIconNode.js';
import createAcquisitionSectionHeading from './createAcquisitionSectionHeading.js';
import createAcquisitionSignOutBinding from './createAcquisitionSignOutBinding.js';
import createAcquisitionSignOutNode from './createAcquisitionSignOutNode.js';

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

/*** Reference one published Ionicons glyph as portable icon data. */
function ionicon(name: string) {
  return { name, provider: 'Ionicons' } as const;
}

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
  { value: 'not-reached', label: 'Not reached', icon: ionicon('call-outline') },
  { value: 'interested', label: 'Interested', icon: ionicon('checkmark-outline') },
  { value: 'follow-up', label: 'Follow-up', icon: ionicon('calendar-outline') },
  { value: 'no-need', label: 'No need', icon: ionicon('close-outline') },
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

/*** Read the UID named by the company detail route. */
function routeUid(): BindingExpression {
  return { capability: 'navigator.route', path: 'params.uid' };
}

/*** Resolve whether the repeated company is the one named by the detail route. */
function isActiveCompany(alias: string): BindingExpression {
  return {
    kind: 'lookup',
    source: {
      kind: 'transform',
      value: {
        kind: 'filter',
        source: { kind: 'array', items: [{ capability: `context.${alias}` }] },
        rules: [{ path: 'uid', value: routeUid() }],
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
function linkBinding(
  id: string,
  value: BindingExpression,
  missingLabel: string,
  scheme = '',
): ComponentDataBinding {
  const stored = storedText(value);
  return {
    componentId: id,
    componentType: 'Link',
    props: {
      children: {
        value: {
          kind: 'lookup',
          source: stored,
          cases: [{ key: '', value: literal(missingLabel) }],
          fallback: stored,
        },
      },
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

/*** Reload the persisted rows and publish them to the list screen, which owns separate result slots. */
function reloadCompanies(): readonly EventBinding[] {
  return [
    invoke(OPERATION.companyList, { query: fields({ sort: literal('name') }) }, SLOT.companies),
    setState('companies', {
      capability: OPERATION.companyList,
      result: SLOT.companies,
      path: 'data',
    }),
  ];
}

/*** Reload the persisted record of the active company. */
function reloadCompany(): EventBinding {
  return invoke(OPERATION.companyGet, { params: fields({ id: recordField('uid') }) }, SLOT.company);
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

/*** Resolve one stored value for display, using a visible fallback when it is missing. */
function displayText(value: BindingExpression, missing: string): BindingExpression {
  return { kind: 'fallback', value, fallback: literal(missing) };
}

/*** Resolve the label of the stored company status, keeping unknown stored values visible. */
function companyStatusLabel(value: BindingExpression): BindingExpression {
  return {
    kind: 'lookup',
    source: value,
    cases: COMPANY_STATUS_OPTIONS.map((option) => ({
      key: option.value,
      value: literal(option.label),
    })),
    fallback: displayText(value, 'No status'),
  };
}

/*** Describe one Company Basics entry with its icon and resolved value. */
function basicsItem(
  id: string,
  label: string,
  icon: string,
  value: BindingExpression,
): BindingExpression {
  return fields({
    id: literal(id),
    label: literal(label),
    icon: literal(ionicon(icon)),
    value,
  });
}

/*** Project the persisted record into the Company Basics entries. */
function companyBasicsItems(): BindingExpression {
  const website: BindingExpression = {
    kind: 'lookup',
    source: storedText(recordField('website')),
    cases: [{ key: '', value: literal('No website') }],
    fallback: storedText(recordField('website')),
  };
  return {
    kind: 'array',
    items: [
      basicsItem(
        'name',
        'Company name',
        'person-outline',
        displayText(recordField('name'), 'Company name unavailable.'),
      ),
      basicsItem(
        'uid',
        'UID',
        'business-outline',
        displayText(recordField('uid'), 'UID unavailable.'),
      ),
      basicsItem(
        'location',
        'Location',
        'location-outline',
        displayText(recordField('legal_seat'), 'Legal seat unavailable.'),
      ),
      basicsItem(
        'legal-form',
        'Legal form',
        'layers-outline',
        displayText(recordField('legal_form'), 'Legal form unavailable.'),
      ),
      basicsItem('website', 'Website', 'link-outline', website),
      basicsItem('status', 'Status', 'pulse-outline', companyStatusLabel(recordField('status'))),
    ],
  };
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
  type: 'DatePicker' | 'SegmentedControl' | 'Select',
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
    props: {},
    children: [
      createAcquisitionSectionHeading('list-contacts-heading', 'Contacts', 'people-outline'),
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
          props: { direction: 'row', wrap: 'wrap', align: 'center', gap: 'm', py: 's' },
          children: [
            createAcquisitionIconNode('list-contact-avatar', 'person-outline'),
            {
              id: 'list-contact-identity',
              type: 'View',
              props: { flex: 1, minWidth: 120, gap: 'xxs' },
              children: [
                { id: 'list-contact-name', type: 'Text', props: { text: '', weight: 'bold' } },
                createTextNode('list-contact-role', '', 'bodySmall'),
              ],
            },
            {
              id: 'list-contact-actions',
              type: 'View',
              props: { flex: 1, minWidth: 180, gap: 'xs' },
              children: [
                contactLink('list-contact-mail', 'mail-outline'),
                contactLink('list-contact-call', 'call-outline'),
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

/*** Create a contact Link whose label and target are bound to the stored contact value. */
function contactLink(id: string, icon: string): UiNode {
  return {
    id,
    type: 'Link',
    props: { children: '', href: '' },
    slots: { leading: [createAcquisitionIconNode(`${id}-icon`, icon)] },
  };
}

/*** Build the chronological activity card: confirmed list plus an append-only log form. */
function activitiesCard(): UiNode {
  return {
    id: 'list-activities',
    type: 'Card',
    props: {},
    children: [
      createAcquisitionSectionHeading('list-activities-heading', 'History', 'time-outline'),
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

/*** Build the persisted company workflow card: follow-up, call result, status, website and notes. */
function workflowCard(): UiNode {
  return {
    id: 'list-workflow',
    type: 'Card',
    props: {},
    children: [
      createAcquisitionSectionHeading('list-workflow-heading', 'Next Step', 'flag-outline'),
      { id: 'list-follow-up-date', type: 'DatePicker', props: { label: 'Follow-up date' } },
      createTextNode('list-call-outcome-label', 'Call result', 'bodySmall'),
      {
        id: 'list-call-outcome-scroll',
        type: 'ScrollView',
        props: { horizontal: true },
        children: [
          {
            id: 'list-call-outcome',
            type: 'SegmentedControl',
            props: { items: CALL_OUTCOME_OPTIONS, presentation: 'icon-text', size: 's' },
          },
        ],
      },
      {
        id: 'list-status-select',
        type: 'Select',
        props: { label: 'Status', options: COMPANY_STATUS_OPTIONS },
      },
      input('list-website-input', 'Company website'),
      input('list-notes-input', 'Notes', true),
      {
        id: 'list-save',
        type: 'Button',
        props: {
          children: 'Save changes',
          variant: 'solid',
          leadingIcon: ionicon('save-outline'),
        },
      },
      createTextNode('list-save-status', '', 'bodySmall'),
    ],
  };
}

/*** Build the selected company header: image, identity, metadata and the list action. */
function companyHeader(): UiNode {
  return {
    id: 'list-company-header',
    type: 'View',
    props: { direction: 'row', wrap: 'wrap', align: 'flex-start', gap: 'm' },
    children: [
      {
        id: 'list-company-mark',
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
        id: 'list-company-identity',
        type: 'View',
        props: { flex: 1, minWidth: 240, gap: 'xs' },
        children: [
          createHeadingNode('list-company-title', 'Company', 2),
          {
            id: 'list-company-meta',
            type: 'View',
            props: { direction: 'row', wrap: 'wrap', align: 'center', gap: 'm' },
            children: [
              createTextNode('list-company-uid', 'Loading company…', 'bodySmall'),
              createTextNode('list-company-seat', '', 'bodySmall'),
              {
                id: 'list-website-link',
                type: 'Link',
                props: { children: '', href: '' },
                slots: {
                  trailing: [createAcquisitionIconNode('list-website-link-icon', 'open-outline')],
                },
              },
              {
                id: 'list-company-status',
                type: 'Badge',
                props: { children: 'No status', color: 'primary', variant: 'soft' },
              },
            ],
          },
        ],
      },
      {
        id: 'list-company-actions',
        type: 'View',
        props: { gap: 'xs', accessibilityLabel: 'Company actions' },
        children: [
          {
            id: 'list-remove',
            type: 'Button',
            props: {
              children: 'Remove from list',
              variant: 'outline',
              leadingIcon: ionicon('trash-outline'),
            },
          },
          createTextNode('list-remove-status', '', 'bodySmall'),
        ],
      },
    ],
  };
}

/*** Build the detail content of one persisted company. */
function detailContent(): UiNode {
  return {
    id: 'list-detail-content',
    type: 'View',
    props: { p: 'm', gap: 'm', accessibilityLabel: 'Acquisition company detail' },
    children: [
      companyHeader(),
      {
        id: 'list-detail-grid',
        type: 'Grid',
        props: { cols: 2, minItemWidth: 320, gap: 'm' },
        children: [
          {
            id: 'list-detail-left',
            type: 'View',
            props: { gap: 'm' },
            children: [
              {
                id: 'list-company-overview',
                type: 'Card',
                props: { title: 'Company Basics' },
                children: [
                  { id: 'list-company-basics', type: 'DescriptionList', props: { items: [] } },
                ],
              },
              contactsCard(),
            ],
          },
          {
            id: 'list-detail-right',
            type: 'View',
            props: { gap: 'm' },
            children: [activitiesCard(), workflowCard()],
          },
        ],
      },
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
      {
        id: 'list-company-row-website',
        type: 'Link',
        props: { children: '', href: '' },
        slots: {
          trailing: [createAcquisitionIconNode('list-company-row-website-icon', 'open-outline')],
        },
      },
    ],
  };
}

/*** Prefer rows a confirmed write published on a detail route over the rows this screen loaded. */
function listRows(): BindingExpression {
  return {
    kind: 'fallback',
    value: listState('companies'),
    fallback: { capability: OPERATION.companyList, result: SLOT.companies, path: 'data' },
  };
}

/*** Label the number of persisted companies. */
function companyCountLabel(): BindingExpression {
  const count: BindingExpression = { kind: 'transform', value: listRows(), transforms: ['length'] };
  return {
    kind: 'fallback',
    value: {
      kind: 'lookup',
      source: count,
      cases: [{ key: 1, value: literal('1 company') }],
      fallback: {
        kind: 'string',
        parts: [{ kind: 'transform', value: count, transforms: ['string'] }, literal(' companies')],
      },
    },
    fallback: literal('0 companies'),
  };
}

/*** Create the Acquisition List master screen with one virtualized list of persisted companies. */
function createListScreen(): ScreenSpec {
  return {
    id: 'acquisition-list',
    name: 'Acquisition list',
    title: 'Acquisition list',
    description: 'Manage the persisted companies you are acquiring, separate from search results.',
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
            branding: [createHeadingNode('acquisition-list-app-bar-brand', 'Acquisition', 2)],
            actions: [createAcquisitionSignOutNode('acquisition-list-sign-out')],
          },
        },
        {
          id: 'list-content',
          type: 'View',
          props: { flex: 1, minHeight: 0, p: 'm', gap: 's' },
          children: [
            createTextNode('list-count', '0 companies', 'bodySmall'),
            {
              id: 'list-companies',
              type: 'FlatList',
              props: {},
              repeat: {
                source: listRows(),
                itemAlias: 'company',
                keyPath: 'uid',
                empty: [
                  createHeadingNode('list-companies-empty-title', 'No companies on the list', 3),
                  createTextNode(
                    'list-companies-empty',
                    'Add a company from the Companies search to start tracking it.',
                    'bodySmall',
                  ),
                ],
              },
              children: [companyRow()],
            },
          ],
        },
      ],
    },
  };
}

/*** Create the persisted company detail screen that loads the routed record and its history. */
function createListCompanyScreen(): ScreenSpec {
  return {
    id: 'acquisition-list-company',
    name: 'Acquisition company',
    title: 'Company',
    description: 'Contacts, history and next step of one persisted company.',
    dataLoaders: [
      {
        capability: OPERATION.companyGet,
        input: { params: fields({ id: routeUid() }) },
        result: SLOT.company,
      },
      {
        capability: OPERATION.contactList,
        input: { query: fields({ 'filter[company_uid]': routeUid() }) },
        result: SLOT.contacts,
      },
      {
        capability: OPERATION.activityList,
        input: {
          query: fields({ 'filter[company_uid]': routeUid(), sort: literal('-occurred_on') }),
        },
        result: SLOT.activities,
      },
    ],
    root: {
      id: 'list-company-root',
      type: 'Screen',
      props: { width: 'wide', scroll: false },
      children: [
        createAcquisitionDetailAppBar('list-company', 'Company'),
        { id: 'list-company-scroll', type: 'ScrollView', props: {}, children: [detailContent()] },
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
    'list-count': textBinding('list-count', 'Text', companyCountLabel()),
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
          ...clearSession,
          {
            target: {
              capability: 'navigator.navigate',
              input: { route: literal('list-company'), params: fields({ uid: rowId }) },
            },
          },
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
      'No website',
    ),
    'list-company-title': textBinding('list-company-title', 'Heading', {
      kind: 'fallback',
      value: recordField('name'),
      fallback: literal('Company'),
    }),
    'list-company-uid': textBinding('list-company-uid', 'Text', {
      kind: 'fallback',
      value: { kind: 'string', parts: [literal('UID: '), recordField('uid')] },
      fallback: literal('Loading company…'),
    }),
    'list-company-seat': textBinding(
      'list-company-seat',
      'Text',
      displayText(recordField('legal_seat'), 'Legal seat unavailable.'),
    ),
    'list-company-status': {
      componentId: 'list-company-status',
      componentType: 'Badge',
      props: { children: { value: companyStatusLabel(recordField('status')) } },
    },
    'list-company-basics': {
      componentId: 'list-company-basics',
      componentType: 'DescriptionList',
      props: { items: { value: companyBasicsItems() } },
    },
    'list-website-link': linkBinding('list-website-link', recordField('website'), 'No website'),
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
      'SegmentedControl',
      'draft.callOutcome',
      'segmentedControl.valueChange',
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
            params: fields({ id: recordField('uid') }),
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
            ...reloadCompanies(),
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
          input: { params: fields({ id: recordField('uid') }) },
          onConfirmed: [
            ...reloadCompanies(),
            deleteState('draft'),
            deleteState('dirty'),
            {
              target: {
                capability: 'navigator.back',
                input: { fallback: fields({ route: literal('list-companies') }) },
              },
            },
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
    'list-contact-call': linkBinding(
      'list-contact-call',
      itemField('contact', 'phone'),
      'No phone',
      'tel:',
    ),
    'list-contact-mail': linkBinding(
      'list-contact-mail',
      itemField('contact', 'email'),
      'No email',
      'mailto:',
    ),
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
              company_uid: recordField('uid'),
              name: listState('contactDraft.name'),
              role: listState('contactDraft.role'),
              email: listState('contactDraft.email'),
              phone: listState('contactDraft.phone'),
            }),
          },
          onConfirmed: [reloadContacts(recordField('uid')), deleteState('contactDraft')],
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
              company_uid: recordField('uid'),
              kind: listStateOr('activityDraft.kind', 'call'),
              occurred_on: listState('activityDraft.occurredOn'),
              summary: listState('activityDraft.summary'),
            }),
          },
          onConfirmed: [reloadActivities(recordField('uid')), deleteState('activityDraft')],
        }),
      },
    },
    'list-activity-status': statusBinding('list-activity-status', 'activity', 'Activity logged.'),
  };
}

/*** Create the bindings that add the loaded company to the persisted Acquisition List. */
function createZefixAddBindings(): ComponentDataBindingRegistry {
  // Zefix is canonical; the LINDAS record of the same UID fills what Zefix does not publish.
  const selected = (zefixPath: string, lindasPath?: string): BindingExpression => {
    const zefix: BindingExpression = {
      capability: 'api.zefix.company.get-by-uid',
      result: 'acquisition.zefix.company',
      path: `0.${zefixPath}`,
    };
    return lindasPath === undefined
      ? zefix
      : {
          kind: 'fallback',
          value: zefix,
          fallback: {
            capability: 'api.lindas-zefix.company.search-by-uid',
            result: 'acquisition.lindas.company',
            path: `0.${lindasPath}`,
          },
        };
  };
  return {
    'company-add-to-list': {
      componentId: 'company-add-to-list',
      componentType: 'Button',
      props: {
        disabled: {
          value: {
            kind: 'lookup',
            source: { kind: 'fallback', value: selected('uid', 'uid'), fallback: literal('') },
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
              uid: selected('uid', 'uid'),
              name: selected('name', 'legalName'),
              legal_seat: selected('legalSeat', 'municipalityName'),
              legal_form: {
                kind: 'transform',
                value: selected('legalForm.uid'),
                transforms: ['string'],
              },
            }),
          },
          onConfirmed: reloadCompanies(),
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

/*** Create the Acquisition List screens and the declarative bindings that connect them to the database operations. */
export default function createAcquisitionListScreen(): {
  readonly bindings: ComponentDataBindingRegistry;
  readonly companyScreen: ScreenSpec;
  readonly screen: ScreenSpec;
} {
  return {
    bindings: {
      'acquisition-list-sign-out': createAcquisitionSignOutBinding('acquisition-list-sign-out'),
      ...createAcquisitionDetailAppBarBindings('list-company', 'list-companies'),
      ...createCompanyBindings(),
      ...createRecordBindings(),
      ...createZefixAddBindings(),
    },
    companyScreen: createListCompanyScreen(),
    screen: createListScreen(),
  };
}
