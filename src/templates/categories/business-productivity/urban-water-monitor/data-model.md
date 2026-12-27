# Urban Water Monitor scientific data model

`createUrbanWaterMonitorDatabase.ts` declares one PostgreSQL data source and one internal REST API
(`/api/urban-water-monitor`, capabilities `api.urban-water-monitor.<resource>.<verb>`). It is a
declaration only: no screen consumes it yet, nothing is deployed and no schema is provisioned.
Connecting it to the app manifest is a separate integration task.

## Official environmental sources

`createUrbanWaterMonitorOfficialEnvironmentalDataSources()` exports the published BAFU hydrology
and NAWA Trend, MeteoSwiss, federal and Zurich geodata, opendata.swiss CKAN, and Eawag Datalakes
descriptors with independently callable operation bindings. It does not add them to the shared
manifest. A composing host must retain the provider response, attribution, units, qualifiers and
provider freshness; resolve the `source_dataset` association; then use the listed internal create
operation. Catalogue and spatial context remain source metadata, while Datalakes model output
targets `model_estimate` separately from measurements. No binding invents an endpoint, credential,
freshness value, or live result.

## Collections

All names carry the `uwm_` prefix. "Append-only" means `list`, `get` and `create`.

| Area         | Append-only                                                                      | Also `update`                                                      |
| ------------ | -------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Sites        |                                                                                  | receiving_waters, catchments, infrastructure, locations, bgi_pairs |
| Observations | environmental_observations, model_estimates, field_observations, media           | source_datasets, events                                            |
| Sampling     | samples, passive_sampler_deployments, passive_sampler_retrievals, custody_events | campaigns, sampling_tasks                                          |
| Analysis     | lab_results, bioassay_results, qa_reviews                                        | pollutants, hypotheses                                             |
| Reports      |                                                                                  | reports                                                            |
| Exchange     | dataset_versions                                                                 |                                                                    |

`published_reports`, `published_datasets` and `dataset_shares` have `list`, `get`, `create` and
`delete`; they are the only removable collections.
Relationships are listed in the data source `metadata.relationships`.

## Scientific rules

- `id` is a client-supplied UUID, except for `dataset_versions`, `dataset_shares` and
  `published_datasets`, whose `id` and time (`ingested_at`, `shared_at`, `published_at`) are
  declared as server-generated. The trusted host also generates the other ids and `ingested_at`.
  `source_id` and `source_record_id` keep the identifiers of the
  originating system, and `qr_code` identifies a physical sample.
- `value_state` is `quantified`, `below_loq`, `non_detect`, `not_measured` or `unknown`. Only
  `quantified` has a `value`, so a measured zero stays distinct from a non-detect. "No sample" is a
  sampling task status (`no_sample`) with a reason, never a value.
- `raw_value` and `qualifier` keep what was reported; `lod`, `loq`, `uncertainty` and
  `reference_basis` stay empty when the source gave none.
- Measurement or observation time is separate from `ingested_at`; samples and observations carry
  `interval_start` and `interval_end` beside `method`.
- Measured and observed records never share a collection with `model_estimates`. Events state their
  own `evidence_class`.
- Corrections of results and observations are new records naming `supersedes_id`. The current
  quality status is the latest `qa_reviews` record, otherwise the value stored at ingestion.
- Custody is the ordered list of `custody_events`; a BGI pair links inflow and outflow samples or
  observations of one infrastructure asset.

## Owner boundaries that are not satisfied

The declaration uses only what the published owner contracts enforce. The trusted Urban Water
Monitor host of `@ankhorage/projects` supplies authentication, role grants, record visibility,
server-derived actors and record ids. These gaps remain:

| Gap                                                        | Owner                                             | Consequence                                                                                                                                                 |
| ---------------------------------------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No per-operation role or row-level rule in the declaration | the composing host                                | Without a host policy the composed API denies all requests. `audience_role` and `project_ref` are data a policy may read; they grant nothing by themselves. |
| No foreign keys, check constraints or composite uniqueness | `@ankhorage/contracts` / `@ankhorage/db-postgres` | Interval order and duplicate `(source_dataset_id, source_record_id)` records are not rejected by storage.                                                   |
| Request rules see the request body only                    | `@ankhorage/api`                                  | A partial update cannot check the stored row.                                                                                                               |
| One record per operation, no cross-operation transaction   | `@ankhorage/api`                                  | A sample and its first custody event are written separately.                                                                                                |
| JSON arrays are bound as SQL arrays                        | `@ankhorage/db-postgres`                          | JSON fields accept objects only.                                                                                                                            |

## Data exchange

`createDataExchangeFeature.ts` returns the screens, routes and bindings under `/data`. Nothing is
part of the app manifest until composed. The package does not depend on `@ankhorage/projects`.

Besides the database API, the screens call `projects.uwm.files.upload`,
`projects.uwm.files.download` and `projects.uwm.science.export` of the trusted host. These are not
part of `createUrbanWaterMonitorDatabase`; the composing Projects host declares them on the same
API with `composeUwmHostApiDefinition` and passes the database API _without_ them to
`createTrustedUwmHost`.

- A `dataset_version` is one preserved file, `raw` or `normalized`, of a source dataset version. It
  is created from an authorized upload (at most 10 MiB) and is never updated. Provider, license and
  source address are copied from the chosen source dataset.
- Tables show every scalar field of their collection; `provenance` stays in the JSON response.
- `dataset_shares` name a project and a role for a host access policy. Publishing adds a
  `published_datasets` copy of the chosen version, which requires provider and license; withdrawing
  deletes that copy.
- Files are downloaded unchanged through a short-lived signed address, only when the caller may see
  a record that references them.
- Visible records of observations, model estimates, samples, laboratory and bioassay results and
  quality reviews export as CSV or XLSX. `raw` omits the normalized numeric `value` where the
  reported text is kept; qualifiers and uncertainty remain.
- `constants/interoperability.ts` maps the fields to WaterML 2.0 and SensorThings. No WaterML file
  is written and no SensorThings server is provided.
