# Urban Water Monitor scientific data model

`createUrbanWaterMonitorDatabase.ts` declares one PostgreSQL data source and one internal REST API
(`/api/urban-water-monitor`, capabilities `api.urban-water-monitor.<resource>.<verb>`). It is a
declaration only: nothing is deployed and no schema is provisioned. The screens in `laboratory/`
consume it, but connecting both to the app manifest is a separate integration task.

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
| Analysis     | lab_results, bioassay_results, qa_reviews, reference_values                      | pollutants, hypotheses                                             |
| Reports      |                                                                                  | reports                                                            |

`published_reports` has `list`, `get`, `create` and `delete`; it is the only removable collection.
Relationships are listed in the data source `metadata.relationships`.

## Scientific rules

- `id` is a server-generated UUID and `ingested_at` the server's UTC receipt time; a client sends
  neither. `source_id` and `source_record_id` keep the identifiers of the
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
- A `reference_value` is a documented statement for one substance, matrix, jurisdiction and document
  version. Nothing evaluates a result against it, and no default threshold exists.
- Custody is the ordered list of `custody_events`; a BGI pair links inflow and outflow samples or
  observations of one infrastructure asset.

## Starter substance evidence

Each starter substance preserves its reviewed name/CAS identity record in `identity_source`. This
source establishes only the identity mapping. It does not verify the starter taxonomy, source
hypothesis, or a regulatory classification. In particular, entries labelled `PMT candidate` are
unverified candidates, not PMT determinations; the PMT/vPvM criteria remain the responsibility of
the relevant regulatory assessment.

## Trusted host operations

`createLaboratoryApi(api)` extends the database API with the three host operations the laboratory
screens call, as documented in `@ankhorage/projects` (`URBAN_WATER_MONITOR_HOST.md`). The result
belongs to the client manifest; `createTrustedUwmHost` still receives the plain database API. The
template neither depends on the host package nor parses, stores or serves a file itself.

| Operation                     | Screen use                                                    |
| ----------------------------- | ------------------------------------------------------------- |
| `projects.uwm.lab.import`     | CSV or XLSX laboratory import                                 |
| `projects.uwm.files.upload`   | Private source file, then a `media` record with its reference |
| `projects.uwm.files.download` | Short-lived signed link for a file the caller may see         |

A picked file is sent as the local upload asset; the generated app's Expo Runtime reads its bytes.
Audit actors (`recorded_by`, `reviewed_by`, `shared_by`, `published_by`) are set by the host from
the authenticated caller, so no form asks for them.

## Owner boundaries that are not satisfied

The declaration uses only what the published owner contracts enforce. These gaps remain:

| Gap                                                        | Owner                                             | Consequence                                                                                                                                                      |
| ---------------------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No per-operation role or row-level rule in the declaration | host `authorizeAsync` policy of `@ankhorage/api`  | Every collection except `published_reports` is private. Without a host policy the composed API denies all requests. `audience_role` is data, not access control. |
| Only rejection codes of HTTP 400 and 409 reach a screen    | `@ankhorage/contracts` / `@ankhorage/runtime`     | `import_incomplete` (HTTP 500), its stored count and rejected row numbers are not shown; an unconfirmed import is reported as possibly incomplete.               |
| No foreign keys, check constraints or composite uniqueness | `@ankhorage/contracts` / `@ankhorage/db-postgres` | References, interval order and duplicate `(source_dataset_id, source_record_id)` records are not rejected by storage.                                            |
| Request rules see the request body only                    | `@ankhorage/api`                                  | A partial update cannot check the stored row.                                                                                                                    |
| One record per operation, no cross-operation transaction   | `@ankhorage/api`                                  | A sample and its first custody event, or an uploaded file and its `media` record, are written separately.                                                        |
| JSON arrays are bound as SQL arrays                        | `@ankhorage/db-postgres`                          | JSON fields accept objects only.                                                                                                                                 |
