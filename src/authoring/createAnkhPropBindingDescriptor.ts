import { STRUCTURE_DESCRIPTOR } from '@ankhorage/contracts';
import { collectBindingCapabilityOptions } from '@ankhorage/runtime/bindings';
import type { StructureDescriptor, StructureValue } from '@ankhorage/structure';
import { isDeepEqual, isRecord, readOwnProperty } from '@ankhorage/utility/object';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

import {
  ANKH_AUTHORING_BINDING_INITIAL_VALUES,
  ANKH_AUTHORING_LITERAL_CHOICES,
  ANKH_AUTHORING_LOOKUP_KEY_CHOICES,
  ANKH_AUTHORING_SOURCE_FREE_CHOICES,
} from '../constants/ankhAuthoringBindingChoices.js';
import type { AnkhAuthoringInputTarget } from '../types/ankh-authoring-inputs.js';
import type { AnkhBindingPosition } from '../types/ankh-binding-positions.js';

import { collectAnkhBindingPositions } from './collectAnkhBindingPositions.js';
import { resolveContractReference } from './resolveContractReference.js';
import { toStructureValue } from './toStructureValue.js';

type Presentation = NonNullable<StructureProjectionInput['presentation']>;
type Choices = NonNullable<Presentation[string]['choices']>;
type Options = NonNullable<Presentation[string]['options']>;

interface Sources {
  readonly capabilities: Options;
  readonly states: Options;
}

const { BindingExpression, BindingLookupKey, PropBinding, SerializableValue } =
  STRUCTURE_DESCRIPTOR.descriptors;

/***
 * Describe one PropBinding draft. Its open expression unions are switched through ZORA choices,
 * state and capability sources come only from the host catalogs, and the accepted value may keep a
 * source the draft already reads but cannot introduce another one.
 */
export function createAnkhPropBindingDescriptor(
  context: Pick<AnkhAuthoringInputTarget, 'bindingCapabilities' | 'stateSources'>,
  draft: unknown,
): Pick<Required<StructureProjectionInput>, 'presentation' | 'resolveReference' | 'structure'> & {
  readonly accepts: (value: unknown) => boolean;
} {
  const structure = PropBinding.descriptor;
  const sources = listSources(context);
  const positions =
    draft === undefined
      ? []
      : collectAnkhBindingPositions(structure, toStructureValue(draft), (position) =>
          isLockedState(position, sources),
        );
  const drafted = listReads(positions);
  return {
    accepts: (value) =>
      listReads(collectAnkhBindingPositions(structure, toStructureValue(value))).every(
        (read) => drafted.some((known) => isDeepEqual(known, read)) || isOfferedRead(read, sources),
      ),
    presentation: createPresentation(positions, sources),
    resolveReference: resolveContractReference,
    structure,
  };
}

/*** Collect the readable capabilities and state paths the host actually supplies. */
function listSources(
  context: Pick<AnkhAuthoringInputTarget, 'bindingCapabilities' | 'stateSources'>,
): Sources {
  const options = context.bindingCapabilities
    ? collectBindingCapabilityOptions(context.bindingCapabilities)
    : [];
  return {
    capabilities: options
      .filter(({ capability }) => capability.binding.bindableAs.includes('source'))
      .map(({ capability, label }) => ({ label, value: capability.id })),
    states: (context.stateSources ?? []).map(({ label, path }) => ({ label, value: path })),
  };
}

/*** A state read stays unchanged in place unless its literal path can be chosen from the host. */
function isLockedState(position: AnkhBindingPosition, sources: Sources): boolean {
  const read = readSource(position);
  return read?.kind === 'state' && (sources.states.length === 0 || literalPath(read) === undefined);
}

/*** Name the source one expression position reads, if it reads any. */
function readSource(
  position: AnkhBindingPosition,
):
  | undefined
  | { readonly kind: 'capability'; readonly source: StructureValue }
  | { readonly kind: 'state'; readonly source: StructureValue } {
  const { definition, value } = position;
  if (definition !== BindingExpression.id || !isRecord(value)) return undefined;
  const capability = readOwnProperty<StructureValue>(value, 'capability');
  if (capability !== undefined) return { kind: 'capability', source: capability };
  const path = readOwnProperty<StructureValue>(value, 'path');
  return readOwnProperty(value, 'kind') === 'state' && path !== undefined
    ? { kind: 'state', source: path }
    : undefined;
}

/*** List every source one visited draft reads. */
function listReads(positions: readonly AnkhBindingPosition[]) {
  return positions.flatMap((position) => readSource(position) ?? []);
}

/*** Read the path of a state read that names it literally. */
function literalPath(read: NonNullable<ReturnType<typeof readSource>>): string | undefined {
  if (!isRecord(read.source) || readOwnProperty(read.source, 'kind') !== 'literal')
    return undefined;
  const path = readOwnProperty(read.source, 'value');
  return typeof path === 'string' ? path : undefined;
}

/*** Hold a newly introduced read to the sources the host offers. */
function isOfferedRead(
  read: NonNullable<ReturnType<typeof readSource>>,
  sources: Sources,
): boolean {
  const source = read.kind === 'state' ? literalPath(read) : read.source;
  const offered = read.kind === 'state' ? sources.states : sources.capabilities;
  return offered.some(({ value }) => value === source);
}

/*** Hint every visited position: its choices, its host options or why it cannot change. */
function createPresentation(
  positions: readonly AnkhBindingPosition[],
  sources: Sources,
): Presentation {
  const choices = expressionChoices(sources);
  const statePaths = positions.flatMap((position) =>
    readSource(position)?.kind === 'state' ? [presentationKey([...position.path, 'path'])] : [],
  );
  const hints = positions.flatMap((position): (readonly [string, Presentation[string]])[] => {
    const key = presentationKey(position.path);
    if (position.locked) return [[key, { readOnly: true }]];
    // A state path is chosen from the host, not composed from expressions.
    if (statePaths.some((path) => key === path || key.startsWith(`${path}/`))) return [];
    if (position.definition === SerializableValue.id) {
      return [[key, { choices: ANKH_AUTHORING_LITERAL_CHOICES }], ...additionHints(position)];
    }
    if (position.definition === BindingLookupKey.id) {
      return [[key, { choices: ANKH_AUTHORING_LOOKUP_KEY_CHOICES }]];
    }
    if (position.definition !== BindingExpression.id) return additionHints(position);
    const read = readSource(position);
    if (read?.kind === 'state') return stateHints(position, read, choices, sources);
    if (read?.kind === 'capability') return capabilityHints(position, read, choices, sources);
    return [[key, { choices }]];
  });
  return Object.fromEntries(hints);
}

/***
 * Declare what an added list item, map entry or absent optional field starts with, because the
 * structure alone cannot build a value of a recursive contract.
 */
function additionHints(position: AnkhBindingPosition): (readonly [string, Presentation[string]])[] {
  const { descriptor, path, value } = position;
  const additions: (readonly [string, StructureDescriptor])[] =
    descriptor?.kind === 'ordered-list' && Array.isArray(value)
      ? [[`${value.length}`, descriptor.item]]
      : descriptor?.kind === 'value-map'
        ? [['*', descriptor.value]]
        : descriptor?.kind === 'object' && isRecord(value)
          ? Object.entries(descriptor.fields)
              .filter(([name, field]) => field.optional === true && !Object.hasOwn(value, name))
              .map(([name, field]) => [name, field.value])
          : [];
  return additions.flatMap(([segment, added]) => {
    const initialValue =
      added.kind === 'ref'
        ? readOwnProperty<StructureValue>(ANKH_AUTHORING_BINDING_INITIAL_VALUES, added.id)
        : undefined;
    return initialValue === undefined
      ? []
      : [[presentationKey([...path, segment]), { initialValue }]];
  });
}

/*** Offer only the expression forms the host can supply a valid starting value for. */
function expressionChoices(sources: Sources): Choices {
  const [state] = sources.states;
  const [capability] = sources.capabilities;
  return [
    ...ANKH_AUTHORING_SOURCE_FREE_CHOICES,
    ...(state
      ? [
          {
            label: 'State',
            initialValue: { kind: 'state', path: { kind: 'literal', value: state.value } },
          },
        ]
      : []),
    ...(capability
      ? [{ label: 'Capability', initialValue: { capability: capability.value } }]
      : []),
  ];
}

/*** Choose the literal state path from the host, keeping the one already read selectable. */
function stateHints(
  position: AnkhBindingPosition,
  read: NonNullable<ReturnType<typeof readSource>>,
  choices: Choices,
  sources: Sources,
): (readonly [string, Presentation[string]])[] {
  const path = [...position.path, 'path'];
  const current = literalPath(read);
  if (sources.states.length === 0 || current === undefined) {
    const description = 'The host offers no editor for this state source; it is kept unchanged.';
    return [[presentationKey(position.path), { choices, description }]];
  }
  return [
    [presentationKey(position.path), { choices }],
    [presentationKey([...path, 'kind']), { readOnly: true }],
    [
      presentationKey([...path, 'value']),
      { label: 'State path', options: keepOption(sources.states, current) },
    ],
  ];
}

/*** Choose the capability from the host sources, keeping the one already read selectable. */
function capabilityHints(
  position: AnkhBindingPosition,
  read: NonNullable<ReturnType<typeof readSource>>,
  choices: Choices,
  sources: Sources,
): (readonly [string, Presentation[string]])[] {
  const key = presentationKey(position.path);
  const field = presentationKey([...position.path, 'capability']);
  const current = typeof read.source === 'string' ? read.source : undefined;
  if (sources.capabilities.length === 0 || current === undefined) {
    const description = 'The host offers no capability source; this one is kept unchanged.';
    return [
      [key, { choices, description }],
      [field, { readOnly: true }],
    ];
  }
  return [
    [key, { choices }],
    [field, { options: keepOption(sources.capabilities, current) }],
  ];
}

/*** Keep the current source among the options even when the host no longer offers it. */
function keepOption(options: Options, current: string): Options {
  return options.some(({ value }) => value === current)
    ? options
    : [...options, { label: current, value: current }];
}

/*** Key one value path the way ZORA looks presentation hints up. */
function presentationKey(path: readonly string[]): string {
  return path.map(encodeURIComponent).join('/');
}
