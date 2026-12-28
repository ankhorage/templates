import type {
  UwmPollutantLoadDiagnostic,
  UwmPollutantLoadRange,
  UwmPollutantLoadScenarioInput,
  UwmPollutantLoadScenarioResult,
  UwmScenarioRange,
} from './types.js';

/***
 * Calculate a pollutant-load screening scenario from caller-supplied runoff, concentration and
 * optional BGI assumptions. It records bounds directly and does not infer climate, retention or
 * contaminant fate.
 */
export default function calculateUwmPollutantLoadScenario(
  input: UwmPollutantLoadScenarioInput,
): UwmPollutantLoadScenarioResult {
  const diagnostics = validateInput(input);
  if (diagnostics.length > 0) {
    return {
      status: diagnostics.some(({ kind }) => kind === 'incompatible_input')
        ? 'incompatible'
        : 'incomplete',
      input,
      diagnostics,
    };
  }
  const runoffVolume = resolveRunoffVolume(input);
  const incomingLoad = toLoadRange(multiplyRanges(runoffVolume, input.concentration, 0.001));
  const treatmentFraction =
    input.bgiTreatment === undefined
      ? undefined
      : multiplyRanges(
          input.bgiTreatment.treatedRunoffFraction,
          input.bgiTreatment.retainedPollutantFraction,
        );
  const bgiRetainedLoad =
    treatmentFraction === undefined
      ? undefined
      : toLoadRange(multiplyRanges(incomingLoad, treatmentFraction));
  const downstreamLoad =
    bgiRetainedLoad === undefined ? incomingLoad : subtractRanges(incomingLoad, bgiRetainedLoad);
  return {
    status: 'complete',
    input,
    candidate: {
      parameter: input.pollutant,
      value: downstreamLoad.point,
      unit: 'kg',
      model_name: input.provenance.modelName,
      model_version: input.provenance.modelVersion,
      ...(input.locationId === undefined ? {} : { location_id: input.locationId }),
      ...(input.eventId === undefined ? {} : { event_id: input.eventId }),
      interval_start: input.intervalStart,
      interval_end: input.intervalEnd,
    },
    incomingLoad,
    downstreamLoad,
    ...(bgiRetainedLoad === undefined ? {} : { bgiRetainedLoad }),
    conversion: '1 mg/L = 0.001 kg/m3',
    unresolvedMassPathways: resolveUnresolvedMassPathways(input),
    diagnostics: [],
  };
}

/*** Resolve runoff volume in cubic metres from the explicitly selected input basis. */
function resolveRunoffVolume(input: UwmPollutantLoadScenarioInput): UwmScenarioRange {
  if (input.runoff.kind === 'measured_runoff_volume') return input.runoff.volume;
  return multiplyRanges(
    multiplyRanges(input.runoff.catchmentArea, input.runoff.precipitationDepth, 0.001),
    input.runoff.runoffCoefficient,
  );
}

/*** Multiply bounded values while preserving the conservative lower and upper combinations. */
function multiplyRanges(
  left: UwmScenarioRange | UwmPollutantLoadRange,
  right: UwmScenarioRange | UwmPollutantLoadRange,
  factor = 1,
): UwmScenarioRange {
  return {
    point: left.point * right.point * factor,
    lower: left.lower * right.lower * factor,
    upper: left.upper * right.upper * factor,
  };
}

/*** Mark a mass range as kilograms only after the documented concentration conversion is applied. */
function toLoadRange(range: UwmScenarioRange): UwmPollutantLoadRange {
  return { unit: 'kg', ...range };
}

/*** Subtract an accounted retained load without claiming anything about its eventual fate. */
function subtractRanges(
  incoming: UwmPollutantLoadRange,
  retained: UwmPollutantLoadRange,
): UwmPollutantLoadRange {
  return {
    unit: 'kg',
    point: incoming.point - retained.point,
    lower: incoming.lower - retained.upper,
    upper: incoming.upper - retained.lower,
  };
}

/*** Keep unaccounted or retained contaminant pathways explicit in every completed estimate. */
function resolveUnresolvedMassPathways(input: UwmPollutantLoadScenarioInput): readonly string[] {
  return input.bgiTreatment === undefined
    ? ['No BGI treatment assumptions supplied; contaminant fate remains unknown.']
    : [
        'BGI-retained mass is not destroyed; its storage, remobilisation and receptor pathways remain unknown.',
        'Untreated runoff and downstream receptor pathways remain unknown unless separately accounted for.',
      ];
}

/*** Reject incomplete, non-finite, invalid-range, unit and coverage inputs before calculation. */
function validateInput(
  input: UwmPollutantLoadScenarioInput,
): readonly UwmPollutantLoadDiagnostic[] {
  return [
    ...requiredTextDiagnostics(input),
    ...(input.concentrationUnit === 'mg/L'
      ? []
      : [{ kind: 'incompatible_input' as const, message: 'Concentration must use mg/L.' }]),
    ...rangeDiagnostics('Concentration', input.concentration, false),
    ...runoffDiagnostics(input),
    ...bgiDiagnostics(input),
    ...intervalDiagnostics(input),
  ];
}

/*** Require caller-owned identities and documented provenance rather than fabricating either. */
function requiredTextDiagnostics(
  input: UwmPollutantLoadScenarioInput,
): readonly UwmPollutantLoadDiagnostic[] {
  const required = [
    ['Scenario identifier', input.scenarioId],
    ['Pollutant', input.pollutant],
    ['Model name', input.provenance.modelName],
    ['Model version', input.provenance.modelVersion],
    ['Input basis', input.provenance.inputBasis],
  ] as const;
  return required
    .flatMap(([name, value]) =>
      value.trim().length === 0
        ? [{ kind: 'missing_input' as const, message: `${name} is required.` }]
        : [],
    )
    .concat(
      input.provenance.sources.length === 0
        ? [{ kind: 'missing_input' as const, message: 'At least one input source is required.' }]
        : [],
    );
}

/*** Validate the selected runoff basis and its native physical units. */
function runoffDiagnostics(
  input: UwmPollutantLoadScenarioInput,
): readonly UwmPollutantLoadDiagnostic[] {
  if (input.runoff.kind === 'measured_runoff_volume') {
    return input.runoff.unit === 'm3'
      ? rangeDiagnostics('Runoff volume', input.runoff.volume, false)
      : [{ kind: 'incompatible_input', message: 'Runoff volume must use m3.' }];
  }
  return [
    ...(input.runoff.areaUnit === 'm2'
      ? rangeDiagnostics('Catchment area', input.runoff.catchmentArea, false)
      : [{ kind: 'incompatible_input' as const, message: 'Catchment area must use m2.' }]),
    ...(input.runoff.precipitationUnit === 'mm'
      ? rangeDiagnostics('Precipitation depth', input.runoff.precipitationDepth, false)
      : [{ kind: 'incompatible_input' as const, message: 'Precipitation depth must use mm.' }]),
    ...(input.runoff.coefficientUnit === '1'
      ? rangeDiagnostics('Runoff coefficient', input.runoff.runoffCoefficient, true)
      : [
          {
            kind: 'incompatible_input' as const,
            message: 'Runoff coefficient must be dimensionless.',
          },
        ]),
  ];
}

/*** Validate BGI assumptions only when the caller elects to account for a treatment fraction. */
function bgiDiagnostics(
  input: UwmPollutantLoadScenarioInput,
): readonly UwmPollutantLoadDiagnostic[] {
  return input.bgiTreatment === undefined
    ? []
    : [
        ...rangeDiagnostics(
          'Treated runoff fraction',
          input.bgiTreatment.treatedRunoffFraction,
          true,
        ),
        ...rangeDiagnostics(
          'Retained pollutant fraction',
          input.bgiTreatment.retainedPollutantFraction,
          true,
        ),
        ...(input.bgiTreatment.basis.trim().length === 0
          ? [{ kind: 'missing_input' as const, message: 'BGI treatment basis is required.' }]
          : []),
      ];
}

/*** Require a finite ordered range and fractions confined to zero through one. */
function rangeDiagnostics(
  name: string,
  range: UwmScenarioRange,
  fraction: boolean,
): readonly UwmPollutantLoadDiagnostic[] {
  const values = [range.lower, range.point, range.upper];
  if (values.some((value) => !Number.isFinite(value))) {
    return [
      { kind: 'missing_input', message: `${name} requires finite lower, point and upper values.` },
    ];
  }
  if (range.lower > range.point || range.point > range.upper || range.lower < 0) {
    return [
      {
        kind: 'incompatible_input',
        message: `${name} bounds must satisfy 0 <= lower <= point <= upper.`,
      },
    ];
  }
  return fraction && range.upper > 1
    ? [{ kind: 'incompatible_input', message: `${name} must be between 0 and 1.` }]
    : [];
}

/*** Require a valid, non-empty time interval for concentration and runoff coverage. */
function intervalDiagnostics(
  input: UwmPollutantLoadScenarioInput,
): readonly UwmPollutantLoadDiagnostic[] {
  const start = Date.parse(input.intervalStart);
  const end = Date.parse(input.intervalEnd);
  return Number.isFinite(start) && Number.isFinite(end) && start < end
    ? []
    : [
        {
          kind: 'incompatible_input',
          message: 'Scenario interval must contain valid, ordered start and end timestamps.',
        },
      ];
}
