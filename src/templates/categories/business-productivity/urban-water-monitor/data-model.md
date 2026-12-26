# Urban Water Monitor scientific data model

`createUrbanWaterMonitorDatabase.ts` declares one PostgreSQL data source and one internal REST API
(`/api/urban-water-monitor`, capabilities `api.urban-water-monitor.<resource>.<verb>`). It is a
declaration only: nothing is deployed and no schema is provisioned. The screens of
`features/scientific-sampling` bind to it; connecting both to the app manifest is a separate
integration task.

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

`published_reports` has `list`, `get`, `create` and `delete`; it is the only removable collection.
Relationships are listed in the data source `metadata.relationships`.

## Scientific rules

- `id` is a client-supplied UUID. `source_id` and `source_record_id` keep the identifiers of the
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

## Scientific sampling screens

`createScientificSamplingFeature()` exports six screens (planner, samples, passive samplers,
continuous sensors, field notes, chain of custody), their bindings and their routes. Community
events and campaigns are not reused. List results are read from the `data` member of the response.

- Planned methods are `sampling_task.method`; passive sampler calibration is the `calibration` object
  of a deployment or retrieval.
- A continuous sensor yields `environmental_observations` with `method: continuous_sensor`, entered
  by a person. No readings are generated.
- Identifiers from QR codes are typed, and photos are saved as the address of an already stored
  file.

## Owner boundaries that are not satisfied

The declaration uses only what the published owner contracts enforce. These gaps remain:

| Gap                                                        | Owner                                             | Consequence                                                                                                                                                      |
| ---------------------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No per-operation role or row-level rule in the declaration | host `authorizeAsync` policy of `@ankhorage/api`  | Every collection except `published_reports` is private. Without a host policy the composed API denies all requests. `audience_role` is data, not access control. |
| No server-stamped actor or time                            | `@ankhorage/api`                                  | `recorded_by`, `reviewed_by` and `ingested_at` are client claims.                                                                                                |
| No generated record id or current time                     | `@ankhorage/api` or `@ankhorage/runtime`          | Bindings cannot produce the required `id` and `ingested_at`, so every `create` is rejected unless the host transport assigns both. The screens report the error. |
| No camera scan event and no binary upload                  | `@ankhorage/zora` and storage owner               | QR codes are typed and photos are referenced by address.                                                                                                         |
| No foreign keys, check constraints or composite uniqueness | `@ankhorage/contracts` / `@ankhorage/db-postgres` | References, interval order and duplicate `(source_dataset_id, source_record_id)` records are not rejected by storage.                                            |
| Request rules see the request body only                    | `@ankhorage/api`                                  | A publication does not verify that the report is approved, and a partial update cannot check the stored row.                                                     |
| One record per operation, no cross-operation transaction   | `@ankhorage/api`                                  | A sample and its first custody event are written separately.                                                                                                     |
| Media is a reference only                                  | storage owner                                     | `media` stores `uri`, `media_type` and `checksum`; binary upload is not declared.                                                                                |
| JSON arrays are bound as SQL arrays                        | `@ankhorage/db-postgres`                          | JSON fields accept objects only.                                                                                                                                 |
