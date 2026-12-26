# Urban Water Monitor event monitoring

`event-monitoring/` holds four screens with their bindings and routes (`/monitoring…`) and the rules
behind them. `createUwmEventMonitoring()` returns them for a later composition; the shipped manifest
does not include them yet, and nothing is deployed or provisioned.

## Rules

- **Candidates** (`createUwmEventCandidates`): quantified, not rejected records above a stated
  threshold are merged per location, evidence class and dataset while the gap stays within a stated
  limit. Every rule carries its basis; nothing has a default. Overflow candidates come only from
  `overflow` records, never from rainfall or discharge. A candidate is unsaved.
- **Assessment** (`assessUwmEvent`): `modelled` events are `inferred`. An overflow is documented only
  by a measured or observed overflow record. The context window is a study choice with a basis, not
  a first-flush assumption. Absent evidence is listed.
- **Priorities** (`rankUwmSamplingLocations`): the event location and its infrastructure before the
  catchment; unsampled points first within a tier. It is not a risk score.
- **Comparison** (`compareUwmModelEstimates`): same parameter, unit, location and interval. No limit,
  compliance or safety judgement.

## Host operations

`uwmEventRules`, exported by `@ankhorage/templates`, is the `UwmEventRules` implementation that
`createTrustedUwmHost` from `@ankhorage/projects` accepts. The package does not depend on Projects.

The screens call that host's operations. They are not part of
`createUrbanWaterMonitorDatabase`; a composing manifest has to declare them on the same API, for
example with `composeUwmHostApiDefinition` from `@ankhorage/projects`. The host also generates record
ids and `ingested_at`, so the screens never send them.

| Screen             | Operation                                                  |
| ------------------ | ---------------------------------------------------------- |
| Timeline           | `projects.uwm.events.candidates`, then `event.create`      |
| Event evidence     | `projects.uwm.events.evidence` (assessment)                |
| Risk context       | `projects.uwm.events.evidence` (sampling priorities)       |
| Risk context       | `hypothesis.create`, `hypothesis.update` (interpretations) |
| Scientific results | `projects.uwm.measurements.compare`                        |

Results of the three host operations are event result slots. The app's runtime has to keep them
(`operationInvalidationSource` or `writeResultSlot` of the released Runtime), or the screens show
nothing after the call.

Overflow, context and measurement lists use the stored event start and end as declared range filters.
An event without an end has no inferred window.

## Limits

- A saved candidate carries its location only. The source records state no catchment or
  infrastructure, so none is added, and sampling priorities for it rank the recorded location only.
- Every save adds a record; a repeated save of one candidate or interpretation is not detected.
- The assessment is not stored. Interpretations are stored as hypotheses.
