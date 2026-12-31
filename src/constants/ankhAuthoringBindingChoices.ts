import { STRUCTURE_DESCRIPTOR } from '@ankhorage/contracts';
import type { StructurePresentationChoice } from '@ankhorage/zora/structure-projection';

const EMPTY_TEXT = { kind: 'literal', value: '' } as const;
const EMPTY_LIST = { kind: 'array', items: [] } as const;

/*** Binding expression forms that start from a valid value without any host source. */
export const ANKH_AUTHORING_SOURCE_FREE_CHOICES: readonly StructurePresentationChoice[] = [
  { label: 'Literal', initialValue: EMPTY_TEXT },
  { label: 'Text template', initialValue: { kind: 'string', parts: [] } },
  {
    label: 'Lookup',
    initialValue: { kind: 'lookup', source: EMPTY_TEXT, cases: [], fallback: EMPTY_TEXT },
  },
  {
    label: 'Fallback',
    initialValue: { kind: 'fallback', value: EMPTY_TEXT, fallback: EMPTY_TEXT },
  },
  { label: 'Transform', initialValue: { kind: 'transform', value: EMPTY_TEXT, transforms: [] } },
  { label: 'Filter', initialValue: { kind: 'filter', source: EMPTY_LIST, rules: [] } },
  { label: 'Project', initialValue: { kind: 'project', source: EMPTY_LIST, fields: {} } },
  { label: 'Object', initialValue: { kind: 'object', fields: {} } },
  { label: 'List', initialValue: EMPTY_LIST },
];

/*** Value types a literal can be switched between. */
export const ANKH_AUTHORING_LITERAL_CHOICES: readonly StructurePresentationChoice[] = [
  { initialValue: '', label: 'Text' },
  { initialValue: 0, label: 'Number' },
  { initialValue: false, label: 'Boolean' },
  { label: 'List', initialValue: [] },
  { label: 'Object', initialValue: {} },
  { initialValue: null, label: 'Empty' },
];

/*** Scalar types a lookup case key can be switched between. */
export const ANKH_AUTHORING_LOOKUP_KEY_CHOICES: readonly StructurePresentationChoice[] = [
  { initialValue: '', label: 'Text' },
  { initialValue: 0, label: 'Number' },
  { initialValue: false, label: 'Boolean' },
  { initialValue: null, label: 'Empty' },
];

const {
  BindingArrayExistenceRule,
  BindingArrayFilterRule,
  BindingCondition,
  BindingExpression,
  BindingLookupCase,
} = STRUCTURE_DESCRIPTOR.descriptors;

/*** Values written when an entry of a recursive binding contract is added. */
export const ANKH_AUTHORING_BINDING_INITIAL_VALUES = {
  [BindingArrayExistenceRule.id]: { operator: 'exists', path: '' },
  [BindingArrayFilterRule.id]: { path: '', value: EMPTY_TEXT },
  [BindingCondition.id]: { operator: 'exists', source: EMPTY_TEXT },
  [BindingExpression.id]: EMPTY_TEXT,
  [BindingLookupCase.id]: { key: '', value: EMPTY_TEXT },
} as const;

/*** Event target forms that start from a valid value without any host capability. */
export const ANKH_AUTHORING_SEARCH_TARGET_CHOICES: readonly StructurePresentationChoice[] = [
  {
    label: 'Federated search',
    initialValue: { identity: { field: '' }, query: EMPTY_TEXT, result: '', rules: [] },
  },
  { label: 'Search continuation', initialValue: { continueSearch: '' } },
];
