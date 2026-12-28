import type { UwmModelEstimate } from '../types/eventMonitoring.js';

/** A point value with caller-supplied lower and upper bounds in the field's stated unit. */
export interface UwmScenarioRange {
  readonly point: number;
  readonly lower: number;
  readonly upper: number;
}

/** Identifies a source or study record used as an explicit scenario input. */
export interface UwmScenarioSource {
  readonly reference: string;
  readonly basis: string;
}

/** Carries the model identity and input provenance that the pure rule must retain. */
export interface UwmScenarioProvenance {
  readonly modelName: string;
  readonly modelVersion: string;
  readonly inputBasis: string;
  readonly sources: readonly UwmScenarioSource[];
}

/** Measured or otherwise documented runoff volume for the same scenario coverage as concentration. */
export interface UwmMeasuredRunoffVolume {
  readonly kind: 'measured_runoff_volume';
  readonly volume: UwmScenarioRange;
  readonly unit: 'm3';
}

/** Runoff volume derived only from stated area, precipitation depth and runoff coefficient. */
export interface UwmCatchmentRunoffVolume {
  readonly kind: 'catchment_runoff';
  readonly catchmentArea: UwmScenarioRange;
  readonly areaUnit: 'm2';
  readonly precipitationDepth: UwmScenarioRange;
  readonly precipitationUnit: 'mm';
  readonly runoffCoefficient: UwmScenarioRange;
  readonly coefficientUnit: '1';
}

/** Explicit BGI mass-accounting assumptions; retained mass is never treated as destroyed. */
export interface UwmBgiTreatmentAssumptions {
  readonly treatedRunoffFraction: UwmScenarioRange;
  readonly retainedPollutantFraction: UwmScenarioRange;
  readonly basis: string;
}

/** All inputs for one reproducible pollutant-load screening scenario. */
export interface UwmPollutantLoadScenarioInput {
  readonly scenarioId: string;
  readonly pollutant: string;
  readonly locationId?: string;
  readonly eventId?: string;
  readonly intervalStart: string;
  readonly intervalEnd: string;
  readonly concentration: UwmScenarioRange;
  readonly concentrationUnit: 'mg/L';
  readonly runoff: UwmMeasuredRunoffVolume | UwmCatchmentRunoffVolume;
  readonly bgiTreatment?: UwmBgiTreatmentAssumptions;
  readonly provenance: UwmScenarioProvenance;
}

/** A host-persistable model estimate that intentionally has no server-generated identifier. */
export type UwmModelEstimateCandidate = Omit<UwmModelEstimate, 'id' | 'uncertainty'>;

/** A calculated mass range in kilograms, retaining the stated bounds rather than inventing a distribution. */
export interface UwmPollutantLoadRange {
  readonly unit: 'kg';
  readonly point: number;
  readonly lower: number;
  readonly upper: number;
}

/** A diagnostic that distinguishes missing information from physically incompatible input. */
export interface UwmPollutantLoadDiagnostic {
  readonly kind: 'missing_input' | 'incompatible_input';
  readonly message: string;
}

/** The pure calculation result, including exact input provenance and unresolved mass pathways. */
export type UwmPollutantLoadScenarioResult =
  | {
      readonly status: 'complete';
      readonly input: UwmPollutantLoadScenarioInput;
      readonly candidate: UwmModelEstimateCandidate;
      readonly incomingLoad: UwmPollutantLoadRange;
      readonly downstreamLoad: UwmPollutantLoadRange;
      readonly bgiRetainedLoad?: UwmPollutantLoadRange;
      readonly conversion: '1 mg/L = 0.001 kg/m3';
      readonly unresolvedMassPathways: readonly string[];
      readonly diagnostics: readonly [];
    }
  | {
      readonly status: 'incomplete' | 'incompatible';
      readonly input: UwmPollutantLoadScenarioInput;
      readonly diagnostics: readonly UwmPollutantLoadDiagnostic[];
    };

/** The comparison of caller-supplied baseline and changed precipitation-event scenarios. */
export type UwmPollutantLoadScenarioComparison =
  | {
      readonly status: 'complete';
      readonly baseline: Extract<UwmPollutantLoadScenarioResult, { readonly status: 'complete' }>;
      readonly changed: Extract<UwmPollutantLoadScenarioResult, { readonly status: 'complete' }>;
      readonly downstreamLoadDifference: UwmPollutantLoadRange;
    }
  | {
      readonly status: 'incomplete' | 'incompatible';
      readonly baseline: UwmPollutantLoadScenarioResult;
      readonly changed: UwmPollutantLoadScenarioResult;
      readonly diagnostics: readonly UwmPollutantLoadDiagnostic[];
    };
