/* Record shapes are type aliases so a host can pass its stored rows, typed as plain records. */
/** How the time and occurrence of a stored event are known. */
type UwmEvidenceClass = 'measured' | 'observed' | 'modelled';

/** Stored hydrological event, using the field names of `uwm_events`. */
export type UwmEventRecord = {
  readonly id: string;
  readonly kind: 'rainfall' | 'runoff' | 'overflow';
  readonly evidence_class: UwmEvidenceClass;
  readonly started_at: string;
  readonly ended_at?: string;
  readonly catchment_id?: string;
  readonly location_id?: string;
  readonly infrastructure_id?: string;
};

/** Imported weather or hydrology record, using `uwm_environmental_observations` field names. */
export type UwmSourceObservation = {
  readonly id: string;
  readonly location_id: string;
  readonly parameter: string;
  readonly evidence_class: 'measured' | 'observed';
  readonly value_state: string;
  readonly value?: number;
  readonly unit?: string;
  readonly quality_status?: string;
  readonly measured_at: string;
  readonly interval_start?: string;
  readonly interval_end?: string;
  readonly source_dataset_id?: string;
  readonly source_record_id?: string;
};

/**
 * Explicit candidate rule. No threshold or gap has a default: each needs a stated basis. A rule for
 * rainfall or runoff names its parameter; overflow candidates come only from `overflow` records.
 */
export type UwmCandidateRule = {
  readonly above: number;
  readonly unit: string;
  readonly maximumGapMinutes: number;
  readonly basis: string;
} & (
  | { readonly kind: 'rainfall' | 'runoff'; readonly parameter: string }
  | { readonly kind: 'overflow' }
);

/** An unsaved event proposal; the caller supplies `id` and `ingested_at` when persisting it. */
export interface UwmEventCandidate {
  readonly kind: UwmEventRecord['kind'];
  readonly evidence_class: 'measured' | 'observed';
  readonly started_at: string;
  readonly ended_at: string;
  readonly location_id: string;
  readonly source_dataset_id?: string;
  readonly source_record_id?: string;
  readonly method: string;
  readonly provenance: {
    readonly basis: string;
    readonly observation_ids: readonly string[];
  };
}

/** Context window around an event. It is a documented study choice, never a first-flush law. */
export interface UwmContextWindow {
  readonly minutesBefore: number;
  readonly minutesAfter: number;
  readonly basis: string;
}

export type UwmSampleRecord = {
  readonly id: string;
  readonly location_id: string;
  readonly event_id?: string;
  readonly collected_at?: string;
  readonly interval_start?: string;
  readonly interval_end?: string;
};

export type UwmModelEstimate = {
  readonly id: string;
  readonly parameter: string;
  readonly value: number;
  readonly unit: string;
  readonly model_name: string;
  readonly model_version: string;
  readonly location_id?: string;
  readonly event_id?: string;
  readonly interval_start?: string;
  readonly interval_end?: string;
  readonly uncertainty?: number;
};

export type UwmLocationRecord = {
  readonly id: string;
  readonly name: string;
  readonly catchment_id?: string;
  readonly infrastructure_id?: string;
};
