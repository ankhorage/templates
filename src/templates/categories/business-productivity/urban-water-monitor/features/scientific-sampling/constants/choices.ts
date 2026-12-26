/** Planned sampling methods; a continuous sensor yields interval readings instead of a sample. */
export const METHOD_CHOICES = {
  grab: 'Grab sample',
  composite: 'Composite / autosampler',
  passive: 'Passive sampler',
  continuous_sensor: 'Continuous sensor',
};

/** Methods that yield a physical sample. */
export const SAMPLE_KIND_CHOICES = {
  grab: METHOD_CHOICES.grab,
  composite: METHOD_CHOICES.composite,
  passive: METHOD_CHOICES.passive,
};

export const QC_CHOICES = {
  routine: 'Routine',
  field_blank: 'Field blank',
  trip_blank: 'Trip blank',
  duplicate: 'Duplicate',
};

export const TASK_STATUS_CHOICES = {
  planned: 'Planned',
  assigned: 'Assigned',
  in_progress: 'In progress',
  completed: 'Completed',
  no_sample: 'No sample (reason required)',
  cancelled: 'Cancelled (reason required)',
};

export const CONDITION_CHOICES = { intact: 'Intact', damaged: 'Damaged', lost: 'Lost' };

export const VALUE_STATE_CHOICES = {
  quantified: 'Quantified',
  below_loq: 'Below limit of quantification',
  non_detect: 'Not detected',
  not_measured: 'Not measured',
  unknown: 'Unknown',
};

export const CUSTODY_CHOICES = {
  collected: 'Collected',
  handed_over: 'Handed over',
  received: 'Received',
  stored: 'Stored',
  analysis_started: 'Analysis started',
  disposed: 'Disposed',
};

export const SUBJECT_CHOICES = {
  uwm_field_observations: 'Field note',
  uwm_samples: 'Sample',
  uwm_passive_sampler_deployments: 'Sampler deployment',
  uwm_passive_sampler_retrievals: 'Sampler retrieval',
  uwm_custody_events: 'Custody event',
};

export const MEDIA_TYPE_CHOICES = { 'image/jpeg': 'JPEG photo', 'image/png': 'PNG photo' };
