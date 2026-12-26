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

## Screens

The screens read stored records and can revise a stored interpretation (`hypothesis.update`). The
priority lists apply the location and infrastructure/catchment tiers; they do not reorder by sampling
state. Overflow, context and measurement lists use the stored event start and end as declared range
filters. An event without an end has no inferred window.

## Owner boundaries that are not satisfied

| Gap                                                    | Owner                  | Consequence                                                                              |
| ------------------------------------------------------ | ---------------------- | ---------------------------------------------------------------------------------------- |
| Bindings cannot create a record `id` or a current time | contracts / runtime    | The screens cannot save event candidates or new interpretations; only updates are bound. |
| Bindings cannot run a computation over records         | contracts / runtime    | Candidates, assessment and comparison run in code, not on the screens.                   |
| `list` operations declare equality filters only        | UWM data model (#1641) | Screens cannot restrict records to the context window.                                   |
