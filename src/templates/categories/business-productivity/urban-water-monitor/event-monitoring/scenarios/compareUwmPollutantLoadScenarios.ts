import calculateUwmPollutantLoadScenario from './calculateUwmPollutantLoadScenario.js';
import type {
  UwmPollutantLoadDiagnostic,
  UwmPollutantLoadRange,
  UwmPollutantLoadScenarioComparison,
  UwmPollutantLoadScenarioInput,
  UwmPollutantLoadScenarioResult,
} from './types.js';

/***
 * Compare caller-supplied baseline and changed-event load scenarios without supplying a climate
 * forecast, rainfall multiplier or treatment parameter.
 */
export default function compareUwmPollutantLoadScenarios(
  baselineInput: UwmPollutantLoadScenarioInput,
  changedInput: UwmPollutantLoadScenarioInput,
): UwmPollutantLoadScenarioComparison {
  const baseline = calculateUwmPollutantLoadScenario(baselineInput);
  const changed = calculateUwmPollutantLoadScenario(changedInput);
  const diagnostics = [...resultDiagnostics(baseline), ...resultDiagnostics(changed)];
  if (diagnostics.length > 0) {
    return {
      status: diagnostics.some(({ kind }) => kind === 'incompatible_input')
        ? 'incompatible'
        : 'incomplete',
      baseline,
      changed,
      diagnostics,
    };
  }
  if (baselineInput.pollutant !== changedInput.pollutant) {
    return {
      status: 'incompatible',
      baseline,
      changed,
      diagnostics: [
        { kind: 'incompatible_input', message: 'Scenarios must name the same pollutant.' },
      ],
    };
  }
  if (baselineInput.locationId !== changedInput.locationId) {
    return {
      status: 'incompatible',
      baseline,
      changed,
      diagnostics: [
        { kind: 'incompatible_input', message: 'Scenarios must name the same location.' },
      ],
    };
  }
  if (baseline.status !== 'complete' || changed.status !== 'complete') {
    return {
      status: 'incomplete',
      baseline,
      changed,
      diagnostics: [{ kind: 'missing_input', message: 'Both scenarios require complete inputs.' }],
    };
  }
  return {
    status: 'complete',
    baseline,
    changed,
    downstreamLoadDifference: subtractRanges(changed.downstreamLoad, baseline.downstreamLoad),
  };
}

/*** Read diagnostics from an invalid result while preserving complete results as evidence. */
function resultDiagnostics(
  result: UwmPollutantLoadScenarioResult,
): readonly UwmPollutantLoadDiagnostic[] {
  return result.status === 'complete' ? [] : result.diagnostics;
}

/*** Subtract baseline from changed-event loads while retaining conservative range bounds. */
function subtractRanges(
  changed: UwmPollutantLoadRange,
  baseline: UwmPollutantLoadRange,
): UwmPollutantLoadRange {
  return {
    unit: 'kg',
    point: changed.point - baseline.point,
    lower: changed.lower - baseline.upper,
    upper: changed.upper - baseline.lower,
  };
}
