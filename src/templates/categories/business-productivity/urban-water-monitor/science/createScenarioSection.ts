import type { BindingExpression } from '@ankhorage/contracts';

import { createTextNode } from '../../../../../internal/createTextNode.js';
import { UWM_EVENT_OPERATIONS } from '../event-monitoring/constants/eventMonitoring.js';
import type { ScienceAction, ScienceField, ScienceSection } from '../types/scienceWorkflows.js';
import createScienceForm from './createScienceForm.js';
import { readScienceInput as input } from './readScienceInput.js';

const SCENARIOS = ['baseline', 'changed'] as const;
const RANGES = [
  ['concentration', 'Concentration (mg/L)'],
  ['catchmentArea', 'Catchment area (m2)'],
  ['precipitationDepth', 'Precipitation depth (mm)'],
  ['runoffCoefficient', 'Runoff coefficient (1)'],
] as const;
const BOUNDS = ['point', 'lower', 'upper'] as const;
const SELECTED_EVENT = { capability: 'state.uwmEvents', path: 'eventId' } as const;

/*** Compose documented precipitation scenarios and their published load comparison in event results. */
export default function createScenarioSection(): ScienceSection {
  const fields = SCENARIOS.flatMap(scenarioFields);
  const actions: readonly ScienceAction[] = [
    ...SCENARIOS.flatMap((scenario) => [
      {
        id: `uwm-science-${scenario}-calculate`,
        label: `Calculate ${scenario} load`,
        operation: 'projects.uwm.scenarios.calculate',
        result: `uwmScience.${scenario}.calculated`,
        body: input.object({ input: scenarioInput(scenario) }),
        required: scenarioRequired(scenario),
        requiredContext: [SELECTED_EVENT],
        outputs: [
          { label: 'Status', path: 'status' },
          { label: 'Downstream load point (kg)', path: 'downstreamLoad.point' },
          { label: 'Downstream lower (kg)', path: 'downstreamLoad.lower' },
          { label: 'Downstream upper (kg)', path: 'downstreamLoad.upper' },
          { label: 'Model name', path: 'input.provenance.modelName' },
          { label: 'Model version', path: 'input.provenance.modelVersion' },
          { label: 'Input basis', path: 'input.provenance.inputBasis' },
          { label: 'Source reference', path: 'input.provenance.sources.0.reference' },
          { label: 'Source basis', path: 'input.provenance.sources.0.basis' },
        ],
        details: [
          { label: 'Diagnostics', path: 'diagnostics', field: 'message' },
          { label: 'Unresolved mass pathways', path: 'unresolvedMassPathways' },
        ],
      },
      {
        id: `uwm-science-${scenario}-save`,
        label: `Calculate and save ${scenario} estimate`,
        operation: 'projects.uwm.scenarios.calculate',
        result: `uwmScience.${scenario}.saved`,
        body: input.object({ input: scenarioInput(scenario), persist: input.literal(true) }),
        required: scenarioRequired(scenario),
        requiredContext: [SELECTED_EVENT],
        outputs: [
          { label: 'Result status', path: 'result.status' },
          { label: 'Downstream load point (kg)', path: 'result.downstreamLoad.point' },
          { label: 'Persistence status', path: 'persistence.status' },
        ],
        details: [
          { label: 'Diagnostics when no estimate is saved', path: 'diagnostics', field: 'message' },
        ],
        refresh: {
          capability: UWM_EVENT_OPERATIONS.estimates,
          result: 'uwmEvents.estimates',
          input: {
            query: input.object({
              'filter[event_id]': { capability: 'state.uwmEvents', path: 'eventId' },
            }),
          },
        },
      },
    ]),
    {
      id: 'uwm-science-load-compare',
      label: 'Compare baseline and changed precipitation',
      operation: 'projects.uwm.scenarios.compare',
      result: 'uwmScience.scenarios.compared',
      body: input.object({
        baseline: scenarioInput('baseline'),
        changed: scenarioInput('changed'),
      }),
      required: [...scenarioRequired('baseline'), ...scenarioRequired('changed')],
      requiredContext: [SELECTED_EVENT],
      outputs: [
        { label: 'Comparison status', path: 'status' },
        { label: 'Baseline downstream (kg)', path: 'baseline.downstreamLoad.point' },
        { label: 'Changed downstream (kg)', path: 'changed.downstreamLoad.point' },
        { label: 'Changed minus baseline (kg)', path: 'downstreamLoadDifference.point' },
        { label: 'Difference lower (kg)', path: 'downstreamLoadDifference.lower' },
        { label: 'Difference upper (kg)', path: 'downstreamLoadDifference.upper' },
      ],
      details: [
        { label: 'Diagnostics and incompatibilities', path: 'diagnostics', field: 'message' },
      ],
    },
  ];
  const form = createScienceForm({
    id: 'uwm-science-scenarios',
    title: 'Precipitation and pollutant load scenarios',
    note: 'Enter each model identity, source, interval, concentration and runoff assumption with explicit lower and upper bounds. All values are researcher assumptions; results are modelled estimates in kg, not measurements or compliance findings. Last returned results must be recalculated after any input change.',
    fields,
    actions,
  });
  return {
    nodes: [
      createTextNode(
        'uwm-science-scenario-event-note',
        'The selected event is linked to both scenarios. Use the event evidence above to check its source and sample relationships.',
        'bodySmall',
      ),
      ...form.nodes,
    ],
    bindings: form.bindings,
  };
}

/*** Capture every input required by the published precipitation runoff basis. */
function scenarioFields(scenario: string): readonly ScienceField[] {
  const prefix = `scenario.${scenario}`;
  return [
    { name: `${prefix}.scenarioId`, label: `${scenario} scenario ID` },
    { name: `${prefix}.pollutant`, label: `${scenario} pollutant or parameter` },
    { name: `${prefix}.intervalStart`, label: `${scenario} interval start (ISO 8601)` },
    { name: `${prefix}.intervalEnd`, label: `${scenario} interval end (ISO 8601)` },
    { name: `${prefix}.modelName`, label: `${scenario} model name` },
    { name: `${prefix}.modelVersion`, label: `${scenario} model version` },
    { name: `${prefix}.inputBasis`, label: `${scenario} input basis` },
    { name: `${prefix}.sourceReference`, label: `${scenario} source reference` },
    { name: `${prefix}.sourceBasis`, label: `${scenario} source basis` },
    ...RANGES.flatMap(([name, label]) =>
      BOUNDS.map((bound) => ({
        name: `${prefix}.${name}.${bound}`,
        label: `${scenario} ${label} ${bound}`,
      })),
    ),
  ];
}

/*** Keep the calculate action inactive until all scientific assumptions have been entered. */
function scenarioRequired(scenario: string): readonly string[] {
  return scenarioFields(scenario).map(({ name }) => name);
}

/*** Map authored values to the published scenario input without applying calculation rules. */
function scenarioInput(scenario: string): BindingExpression {
  const prefix = `scenario.${scenario}`;
  return input.object({
    scenarioId: input.text(`${prefix}.scenarioId`),
    pollutant: input.text(`${prefix}.pollutant`),
    eventId: SELECTED_EVENT,
    intervalStart: input.text(`${prefix}.intervalStart`),
    intervalEnd: input.text(`${prefix}.intervalEnd`),
    concentration: input.range(`${prefix}.concentration`),
    concentrationUnit: input.literal('mg/L'),
    runoff: input.object({
      kind: input.literal('catchment_runoff'),
      catchmentArea: input.range(`${prefix}.catchmentArea`),
      areaUnit: input.literal('m2'),
      precipitationDepth: input.range(`${prefix}.precipitationDepth`),
      precipitationUnit: input.literal('mm'),
      runoffCoefficient: input.range(`${prefix}.runoffCoefficient`),
      coefficientUnit: input.literal('1'),
    }),
    provenance: input.object({
      modelName: input.text(`${prefix}.modelName`),
      modelVersion: input.text(`${prefix}.modelVersion`),
      inputBasis: input.text(`${prefix}.inputBasis`),
      sources: input.array([
        input.object({
          reference: input.text(`${prefix}.sourceReference`),
          basis: input.text(`${prefix}.sourceBasis`),
        }),
      ]),
    }),
  });
}
