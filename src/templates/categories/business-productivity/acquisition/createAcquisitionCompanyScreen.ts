import type {
  BindingExpression,
  ComponentDataBinding,
  ComponentDataBindingRegistry,
  ScreenSpec,
  UiNode,
} from '@ankhorage/contracts';

import { createHeadingNode } from '../../../../internal/createHeadingNode.js';
import { createTextNode } from '../../../../internal/createTextNode.js';

import createAcquisitionDetailAppBar from './createAcquisitionDetailAppBar.js';
import createAcquisitionDetailAppBarBindings from './createAcquisitionDetailAppBarBindings.js';

/** Result slot of the canonical Zefix record of the routed UID. */
const ZEFIX_RESULT = 'acquisition.zefix.company';

/** Result slot of the LINDAS record of the routed UID, used where Zefix publishes nothing. */
const LINDAS_RESULT = 'acquisition.lindas.company';

/*** Create a literal binding expression. */
function literal(value: string): BindingExpression {
  return { kind: 'literal', value };
}

/*** Read one field of the loaded Zefix record. */
function zefix(path: string): BindingExpression {
  return { capability: 'api.zefix.company.get-by-uid', result: ZEFIX_RESULT, path: `0.${path}` };
}

/*** Read one field of the loaded LINDAS record. */
function lindas(path: string): BindingExpression {
  return {
    capability: 'api.lindas-zefix.company.search-by-uid',
    result: LINDAS_RESULT,
    path: `0.${path}`,
  };
}

/*** Prefer the richer Zefix value, fill a gap from LINDAS and otherwise say that it is missing. */
function merged(
  zefixPath: string,
  lindasPath: string | undefined,
  missing: string,
): BindingExpression {
  return {
    kind: 'fallback',
    value: zefix(zefixPath),
    fallback:
      lindasPath === undefined
        ? literal(missing)
        : { kind: 'fallback', value: lindas(lindasPath), fallback: literal(missing) },
  };
}

/*** Describe one Company Basics entry of the loaded company. */
function basicsItem(
  id: string,
  label: string,
  icon: string,
  value: BindingExpression,
): BindingExpression {
  return {
    kind: 'object',
    fields: {
      id: literal(id),
      label: literal(label),
      icon: { kind: 'literal', value: { name: icon, provider: 'Ionicons' } },
      value: { kind: 'transform', value, transforms: ['string'] },
    },
  };
}

/*** Project the loaded records into the Company Basics entries. */
function basicsItems(): BindingExpression {
  return {
    kind: 'array',
    items: [
      basicsItem(
        'name',
        'Company name',
        'person-outline',
        merged('name', 'legalName', 'Name unavailable.'),
      ),
      basicsItem('uid', 'UID', 'business-outline', {
        capability: 'navigator.route',
        path: 'params.uid',
      }),
      basicsItem(
        'location',
        'Location',
        'location-outline',
        merged('legalSeat', 'municipalityName', 'Legal seat unavailable.'),
      ),
      basicsItem('legal-form', 'Legal form', 'layers-outline', {
        kind: 'fallback',
        value: zefix('legalForm.name.en'),
        fallback: merged('legalForm.uid', undefined, 'Legal form unavailable.'),
      }),
      basicsItem(
        'status',
        'Status',
        'pulse-outline',
        merged('status', undefined, 'Status unavailable.'),
      ),
    ],
  };
}

/*** State honestly which provider supplied the detail, or that neither has it. */
function sourceNotice(): BindingExpression {
  const found = (value: BindingExpression): BindingExpression => ({
    kind: 'lookup',
    source: { kind: 'fallback', value, fallback: literal('') },
    cases: [{ key: '', value: literal('missing') }],
    fallback: literal('found'),
  });

  return {
    kind: 'lookup',
    source: found(zefix('uid')),
    cases: [{ key: 'found', value: literal('Source: Zefix') }],
    fallback: {
      kind: 'lookup',
      source: found(lindas('uid')),
      cases: [
        {
          key: 'found',
          value: literal('Zefix detail is unavailable. Showing the published LINDAS data.'),
        },
      ],
      fallback: literal('No provider returned details for this UID.'),
    },
  };
}

/*** Bind a text node to one expression with a visible loading state. */
function textBinding(
  componentId: string,
  componentType: 'Heading' | 'Text',
  value: BindingExpression,
  loading: string,
): ComponentDataBinding {
  return {
    componentId,
    componentType,
    props: { text: { value, loading: { state: 'loading', value: literal(loading) } } },
  };
}

/*** Build the company identity, the list action, Company Basics and the Acquisition list hint. */
function detailContent(): readonly UiNode[] {
  return [
    {
      id: 'company-summary',
      type: 'View',
      props: { direction: 'row', wrap: 'wrap', gap: 'm', align: 'flex-start' },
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
            createHeadingNode('company-title', 'Company', 2),
            createTextNode('company-source', '', 'bodySmall'),
          ],
        },
        {
          id: 'company-actions',
          type: 'View',
          props: { gap: 'xs', accessibilityLabel: 'Company actions' },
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
    {
      id: 'company-basics',
      type: 'Card',
      props: { title: 'Company Basics', tone: 'default' },
      children: [{ id: 'company-basics-list', type: 'DescriptionList', props: { items: [] } }],
    },
    {
      id: 'company-acquisition-list-card',
      type: 'Card',
      props: {
        title: 'Acquisition list',
        description:
          'Add this company to manage its contacts, history and next step on the Acquisition list.',
      },
      children: [],
    },
  ];
}

/*** Create the company detail screen that loads both providers for the routed UID. */
function createScreen(): ScreenSpec {
  const uid: BindingExpression = { capability: 'navigator.route', path: 'params.uid' };

  return {
    id: 'acquisition-company',
    name: 'Company',
    title: 'Company',
    description: 'Canonical company detail for one UID.',
    dataLoaders: [
      { capability: 'api.zefix.company.get-by-uid', input: { id: uid }, result: ZEFIX_RESULT },
      {
        capability: 'api.lindas-zefix.company.search-by-uid',
        input: { uid, limit: { kind: 'literal', value: 1 } },
        result: LINDAS_RESULT,
      },
    ],
    root: {
      id: 'company-root',
      type: 'Screen',
      props: { width: 'wide', scroll: false },
      children: [
        createAcquisitionDetailAppBar('company', 'Company'),
        {
          id: 'company-scroll',
          type: 'ScrollView',
          props: {},
          children: [
            {
              id: 'company-content',
              type: 'View',
              props: { p: 'm', gap: 'm', accessibilityLabel: 'Selected company detail' },
              children: [...detailContent()],
            },
          ],
        },
      ],
    },
  };
}

/*** Create the company detail screen and its declarative bindings. */
export default function createAcquisitionCompanyScreen(): {
  readonly bindings: ComponentDataBindingRegistry;
  readonly screen: ScreenSpec;
} {
  return {
    bindings: {
      ...createAcquisitionDetailAppBarBindings('company', 'companies'),
      'company-title': textBinding(
        'company-title',
        'Heading',
        merged('name', 'legalName', 'Company'),
        'Loading company…',
      ),
      'company-source': textBinding('company-source', 'Text', sourceNotice(), 'Loading company…'),
      'company-basics-list': {
        componentId: 'company-basics-list',
        componentType: 'DescriptionList',
        props: { items: { value: basicsItems() } },
      },
    },
    screen: createScreen(),
  };
}
