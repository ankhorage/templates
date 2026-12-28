/** A persisted bioassay result, kept independent from substance measurements. */
export interface UwmBioassayRecord {
  readonly id: string;
  readonly sample_id: string;
  readonly assay_name: string;
  readonly effect_endpoint: string;
  readonly method: string;
  readonly value_state: 'quantified' | 'below_loq' | 'non_detect' | 'not_measured' | 'unknown';
  readonly quality_status: 'unreviewed' | 'accepted' | 'flagged' | 'rejected';
  readonly value?: number;
  readonly raw_value?: string;
  readonly qualifier?: string;
  readonly unit?: string;
  readonly uncertainty?: number;
  readonly uncertainty_basis?: string;
  readonly source_record_id?: string;
  readonly provenance?: unknown;
}

/** The sample and interval that make one result attributable to an effect estimate. */
export interface UwmEffectSample {
  readonly id: string;
  readonly interval_start: string;
  readonly interval_end: string;
}

/** A bioassay record and the source sample interval required for scientific comparison. */
export interface UwmBioassayMeasurement {
  readonly bioassay: UwmBioassayRecord;
  readonly sample: UwmEffectSample;
}

/** A researcher-supplied, versioned empirical relation for one effect endpoint. */
export interface UwmCalibratedEffectModel {
  readonly id: string;
  readonly version: string;
  readonly assay_name: string;
  readonly effect_endpoint: string;
  readonly method: string;
  readonly input_name: string;
  readonly input_unit: string;
  readonly output_unit: string;
  readonly input_range: { readonly minimum: number; readonly maximum: number };
  readonly calibration?: {
    readonly provenance: string;
    readonly relation?: {
      readonly kind: 'linear';
      readonly intercept: number;
      readonly slope: number;
    };
    readonly reported_uncertainty?: number;
    readonly uncertainty_basis?: string;
  };
}

/** One modelled effect estimate with the calibration that generated it. */
export interface UwmEffectModelEstimate {
  readonly sample: UwmEffectSample;
  readonly model: Pick<
    UwmCalibratedEffectModel,
    'id' | 'version' | 'assay_name' | 'effect_endpoint' | 'method' | 'output_unit'
  > & {
    readonly calibration_provenance: string;
  };
  readonly input_name: string;
  readonly input_value: number;
  readonly input_unit: string;
  readonly value: number;
  readonly uncertainty?: number;
  readonly uncertainty_basis?: string;
}

/** A documented paired sampling basis for BGI influent and effluent observations. */
export interface UwmBgiPairingBasis {
  readonly pair_id: string;
  readonly role: 'influent' | 'effluent';
  readonly sample: UwmEffectSample;
  readonly coverage_basis: string;
  readonly flow_basis: string;
}

/** A bioassay result plus the documented BGI pairing basis of its source sample. */
export interface UwmBgiBioassayMeasurement {
  readonly bioassay: UwmBioassayRecord;
  readonly pairing: UwmBgiPairingBasis;
}

/** A comparison that preserves both measurement sources and their matching basis. */
export interface UwmBioassayEffectComparison {
  readonly measurement: UwmBioassayMeasurement;
  readonly estimate: UwmEffectModelEstimate;
  readonly difference: number;
}

/** A BGI difference, not a pollutant-removal or efficacy claim. */
export interface UwmBgiBioassayComparison {
  readonly influent: UwmBgiBioassayMeasurement;
  readonly effluent: UwmBgiBioassayMeasurement;
  readonly difference: number;
  readonly relative_difference: number;
}

/** The result of deciding whether an effect calculation has sufficient supplied evidence. */
export type UwmEffectPredictionResult =
  | { readonly status: 'evaluable'; readonly estimate: UwmEffectModelEstimate }
  | { readonly status: 'not_evaluable'; readonly reasons: readonly string[] };
