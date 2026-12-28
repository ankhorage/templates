/**
 * Neutral UWM exchange profile v1. The draft fields are mapped without making an absent value a
 * scientific assertion; optional values may therefore be missing, unknown or not applicable.
 */
export const UWM_SCIENTIFIC_EXCHANGE_PROFILE = {
  id: 'uwm-scientific-metadata',
  version: '1.0.0',
  publishedDraft: {
    doi: '10.71573/py4f7005',
    figure: 'Figure 2',
    categories: ['what', 'where', 'how', 'log', 'find_it'],
  },
  fields: [
    { id: 'variable.canonical_id', requirement: 'necessary', source: 'published_draft' },
    {
      id: 'variable.alternative_identifier',
      requirement: 'recommended',
      source: 'published_draft',
    },
    { id: 'variable.sample_medium', requirement: 'necessary', source: 'published_draft' },
    { id: 'value.unit', requirement: 'necessary', source: 'published_draft' },
    { id: 'site.provider_identifier', requirement: 'identifying', source: 'published_draft' },
    { id: 'site.coordinates_and_crs', requirement: 'necessary', source: 'published_draft' },
    { id: 'site.context_period', requirement: 'necessary', source: 'published_draft' },
    { id: 'method.version', requirement: 'necessary', source: 'published_draft' },
    {
      id: 'method.composite_and_preparation',
      requirement: 'recommended',
      source: 'published_draft',
    },
    { id: 'result.lod_loq_reporting_limit', requirement: 'recommended', source: 'published_draft' },
    {
      id: 'observation.site_variable_device_time',
      requirement: 'necessary',
      source: 'published_draft',
    },
    { id: 'dataset.doi_version_project_qa', requirement: 'identifying', source: 'published_draft' },
    { id: 'record.value_state', requirement: 'necessary', source: 'uwm_addition' },
    {
      id: 'record.raw_value_provenance_correction',
      requirement: 'necessary',
      source: 'uwm_addition',
    },
    {
      id: 'record.measured_modelled_distinction',
      requirement: 'necessary',
      source: 'uwm_addition',
    },
  ],
} as const;
