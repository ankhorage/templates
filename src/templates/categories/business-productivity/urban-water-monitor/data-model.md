# Urban Water Monitor scientific data model

`createUrbanWaterMonitorDatabase.ts` declares one PostgreSQL data source and one internal REST API
(`/api/urban-water-monitor`, capabilities `api.urban-water-monitor.<resource>.<verb>`). It is a
declaration only: nothing is deployed and no schema is provisioned. The screens of
`features/scientific-sampling` and `laboratory/` bind to it; connecting both to the app manifest is a separate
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

The official-source screens use the published Projects host to record explicitly confirmed BAFU
Hydrology, SwissMetNet, and uniquely identified flat Datalakes observations. Confirmation uses the
last retrieved selection; the host re-fetches and validates it before reconciliation. Catalogue
data, ambiguous series, and model results without a published model version cannot be recorded.
The screen reports host status, recorded count, and reconciliation outcomes without inferring
success from an attempted request.

## Collections

All names carry the `uwm_` prefix. "Append-only" means `list`, `get` and `create`.

| Area         | Append-only                                                                      | Also `update`                                                      |
| ------------ | -------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Sites        |                                                                                  | receiving_waters, catchments, infrastructure, locations, bgi_pairs |
| Observations | environmental_observations, model_estimates, field_observations, media           | source_datasets, events                                            |
| Sampling     | samples, passive_sampler_deployments, passive_sampler_retrievals, custody_events | campaigns, sampling_tasks                                          |
| Analysis     | lab_results, bioassay_results, qa_reviews, reference_values                      | pollutants, hypotheses                                             |
| Reports      |                                                                                  | reports                                                            |
| Exchange     | dataset_versions                                                                 |                                                                    |

`published_reports`, `published_datasets` and `dataset_shares` have `list`, `get`, `create` and
`delete`; they are the only removable collections.
Relationships are listed in the data source `metadata.relationships`.

## Scientific rules

- `id` and `ingested_at` are declared `generatedOnInsert`, as are `shared_at` of `dataset_shares` and
  `published_at` of `published_datasets`; the service rejects client values. `source_id` and
  `source_record_id` keep the identifiers of the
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
- `scientific_variable` gives a canonical identity, domain, medium and default unit; provider
  alternatives are append-only `variable_identifiers`. Chemical records retain their existing
  `pollutant_id` relationship to the pollutant catalog rather than duplicating that catalog.
- `site_identifiers` are provider-scoped external identities. `site_contexts` are append-only,
  effective-dated records for coordinates and explicit CRS, country, site type, catchment area and
  unit, land use, hierarchy, owner and additional information. A later context never overwrites the
  context applicable to an earlier measurement.
- `scientific_methods` are reusable versioned sampling, analytical, calibration or inspection
  descriptions. They retain sampling type, composite semantics and sample preparation. A sampling
  task or sample may name its method and documented trigger; laboratory records may name their
  analytical method and laboratory while retaining the originally reported text.
- `lod`, `loq` and `reporting_limit` are independent optional values. No limit is inferred from a
  censored result, and a reporting limit is not re-labelled as a detection or quantification limit.
- An environmental observation may link its canonical variable and applicable sensor deployment;
  deployments have append-only service records (maintenance, calibration, inspection) and
  effective quality periods. Existing events, custody, field observations and QA reviews remain
  the record of their respective facts.
- Source datasets can retain DOI, version, project and QA documentation. Append-only
  `source_dataset_sites` and `source_dataset_contacts` link scientific site and contact context;
  published datasets retain their publication DOI.

## UWM scientific exchange profile

`constants/scientificExchangeProfile.ts` defines the neutral, versioned
`uwm-scientific-metadata` profile. Its `published_draft` fields trace Figure 2 of the published
water-quality metadata draft (DOI `10.71573/py4f7005`) as `identifying`, `necessary` or
`recommended`; `uwm_addition` fields identify UWM's preservation requirements. The profile does
not make a field mandatory at storage time: omitted values remain missing, `value_state: unknown`
remains unknown, and a context may document non-applicability in its additional information. This
avoids fabricating scientific metadata while keeping exchange consumers able to distinguish state.

The Metadata screen imports an external UTF-8 JSON profile envelope through the published
`projects.uwm.scientific-metadata.import` upload operation. The trusted host checks the profile and
reconciles up to 200 records; the template does not parse or validate the file. Confirmed outcomes
come from the response, while incomplete imports show the typed per-row outcomes in
`runtime.eventOperation.failureDetail`. A failed import can already have created earlier records,
so every reported created, reconciled, conflict, unresolved, incomplete, unknown or unattempted
outcome must be reviewed before retrying.

## Starter substance evidence

Each starter substance preserves its reviewed name/CAS identity record in `identity_source`. This
source establishes only the identity mapping. It does not verify the starter taxonomy, source
hypothesis, or a regulatory classification. In particular, entries labelled `PMT candidate` are
unverified candidates, not PMT determinations; the PMT/vPvM criteria remain the responsibility of
the relevant regulatory assessment.

## Scientific sampling screens

`createScientificSamplingFeature()` exports six screens (planner, samples, passive samplers,
continuous sensors, field notes, chain of custody), their bindings and their routes. Community
events and campaigns are not reused. List results are read from the `data` member of the response.

- Planned methods are `sampling_task.method`; passive sampler calibration is the `calibration` object
  of a deployment or retrieval.
- A continuous sensor yields `environmental_observations` with `method: continuous_sensor`, entered
  by a person. No readings are generated.
- Sample, sampler and container codes are scanned through the ZORA `barcodeScanned` event or typed.
- Photos and files are uploaded with `projects.uwm.files.upload` (10 MiB, private). The `media`
  record stores the returned `uri`, `media_type` and `checksum`, and is written by a second step.
- The bindings only reference the upload operation. The composing owner, `@ankhorage/projects`,
  declares the host API operations; templates neither declares them nor depends on that package.
- The trusted host validates and stores uploads. `recorded_by` is not entered; the host derives it
  from the authenticated caller.

## Laboratory host operations

Laboratory screens call the published `projects.uwm.lab.import`, `projects.uwm.files.upload` and
`projects.uwm.files.download` operations that Projects composes into the Urban Water Monitor API.
Templates declares neither a host endpoint nor a Projects dependency. A picked file is sent as the
local upload asset; Expo Runtime reads its bytes. The host derives audit actors from the authenticated
caller. A named download uses the returned `fileName` with ZORA's `downloadFilename` binding.

An `import_incomplete` failure reports `failureDetail.importedCount` and `failedRow`, including an
imported count of zero. `import_rejected` reports `rejectedRows`; `invalid_file` retains its
code-specific message. Undeclared errors stay generic and do not claim that nothing was stored.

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

## Scientific calculations

The event results screen sends explicitly entered, sourced baseline and changed precipitation
assumptions to `projects.uwm.scenarios.calculate` and `projects.uwm.scenarios.compare`. Each
scenario identifies its event, pollutant, interval, model version, source basis, concentration
range and catchment runoff range with units. Results remain model estimates in kilograms. A
separate save action requests host persistence and refreshes the estimate list only after the
host acknowledges the stored record.

The bioassay screen selects visible samples, measured bioassays and stored model estimates. It
sends the researcher's versioned calibration, domain, relation, uncertainty and provenance to
`projects.uwm.effects.predict`; `projects.uwm.effects.compare` compares the selected measured
bioassay with a selected persisted prediction. The BGI detail screen selects two visible sample
and bioassay records. Its pairing input takes intervals from the selected sample records and
requires an explicit shared coverage and flow basis before `projects.uwm.effects.bgi.compare`.
Missing, incompatible and out-of-domain results are not measurements, zero effects, pollutant
removal, health findings or compliance outcomes.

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
