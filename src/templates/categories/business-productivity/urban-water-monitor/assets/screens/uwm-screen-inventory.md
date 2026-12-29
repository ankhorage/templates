# UWM screen inventory

Every `uwm-reference-*.svg` is a standalone paired visual artifact: the left
composition is the mobile reference and the right composition is the desktop
reference. Tablet uses the same content hierarchy with the approved adaptive
navigation rail. The references are design evidence only; the manifest remains
the runtime authority.

## Navigation contract

- Mobile has exactly five bottom destinations: Home, Map, Field, Data, and
  More. Capture is the contextual primary action in Field, not a sixth tab.
- More groups secondary destinations by Monitoring, Data, and Administration.
- Tablet uses the same groups in an adaptive rail.
- Desktop uses a single grouped sidebar. Detail screens use local back/context
  navigation rather than another global navigation system.

## Inventory

| Areas        | Screen or workflow family            | Current route or scope                                                                                                                                                                                                                                                              | Paired visual reference                          |
| ------------ | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| 1            | Sign in                              | Generic Ankhorage capability; no backend implied                                                                                                                                                                                                                                    | `uwm-reference-01-sign-in.svg`                   |
| 1            | Monitoring context onboarding        | Project and role selection                                                                                                                                                                                                                                                          | `uwm-reference-02-onboarding-context.svg`        |
| 2            | Dashboard                            | `/` (`dashboard`)                                                                                                                                                                                                                                                                   | `uwm-reference-03-dashboard.svg`                 |
| 18           | More navigation                      | Secondary destinations                                                                                                                                                                                                                                                              | `uwm-reference-04-more-navigation.svg`           |
| 3            | Map and monitoring sites             | `/map` (`map`)                                                                                                                                                                                                                                                                      | `uwm-reference-05-map-sites.svg`                 |
| 3            | Monitoring-site detail               | `/map/:site` (`site-detail` family: Riverside Park, Canal Lock, Central District, Maplewood Creek, North Weir, Harbour Basin, Meadow Brook, Linden Spring, East Footbridge, Foundry Ditch, Old Mill Pond, South Reservoir, Stormwater Outfall, Litter Hotspot, Wetland Restoration) | `uwm-reference-06-site-detail.svg`               |
| 4            | Catchments and infrastructure        | Existing catchment feature; context route                                                                                                                                                                                                                                           | `uwm-reference-07-catchments-infrastructure.svg` |
| 4            | Blue-green infrastructure detail     | Wetland/project evidence context                                                                                                                                                                                                                                                    | `uwm-reference-08-bgi-detail.svg`                |
| 5            | Scientific monitoring events         | Pending event-monitoring composition                                                                                                                                                                                                                                                | `uwm-reference-09-events.svg`                    |
| 5            | Event detail and plan                | Pending event-monitoring detail/results/risk/timeline family                                                                                                                                                                                                                        | `uwm-reference-10-event-detail.svg`              |
| 6            | Campaigns and tasks                  | `/campaigns` (`campaigns`)                                                                                                                                                                                                                                                          | `uwm-reference-11-campaigns-tasks.svg`           |
| 6            | Campaign detail                      | `/campaigns/:campaign` (four campaign detail variants)                                                                                                                                                                                                                              | `uwm-reference-12-campaign-detail.svg`           |
| 7            | Field workspace                      | `/capture` (`field-capture`)                                                                                                                                                                                                                                                        | `uwm-reference-13-field-capture.svg`             |
| 7            | Observation capture and review       | `/capture/review`, `/capture/confirmed`; local queued state only                                                                                                                                                                                                                    | `uwm-reference-14-field-observation-form.svg`    |
| 8            | Sample and custody                   | Pending scientific-sampling sample/custody forms                                                                                                                                                                                                                                    | `uwm-reference-15-sample-custody.svg`            |
| 9            | Sensors, maintenance and calibration | Pending scientific-sampling sensor workflow                                                                                                                                                                                                                                         | `uwm-reference-16-sensors-maintenance.svg`       |
| 10           | Laboratory results                   | Pending laboratory import/result workflow                                                                                                                                                                                                                                           | `uwm-reference-17-laboratory-results.svg`        |
| 10           | Pollutant catalogue                  | Pending laboratory pollutant library                                                                                                                                                                                                                                                | `uwm-reference-18-pollutant-catalogue.svg`       |
| 11           | Results and scientific analysis      | `/results` (`results`)                                                                                                                                                                                                                                                              | `uwm-reference-19-results-analysis.svg`          |
| 11           | Model and effect comparison          | #1707 pending; never shown as measured or available                                                                                                                                                                                                                                 | `uwm-reference-20-model-comparison.svg`          |
| 12           | Scientific metadata and provenance   | Metadata profile merged by #1716; composition remains pending                                                                                                                                                                                                                       | `uwm-reference-21-scientific-metadata.svg`       |
| 13           | Quality assurance and control        | Pending quality-review workflow                                                                                                                                                                                                                                                     | `uwm-reference-22-quality-assurance.svg`         |
| 14           | Official sources and integrations    | Official environmental-source feature; actual radar readings are available at `/map/radar` from a selected monitoring location                                                                                                                                                      | `uwm-reference-23-official-sources.svg`          |
| 15           | Import, export and sharing           | Pending trusted-host composition; no false completed transfer                                                                                                                                                                                                                       | `uwm-reference-24-import-export-sharing.svg`     |
| 16           | Reports and scientific publications  | Profile reports and scientific publication metadata                                                                                                                                                                                                                                 | `uwm-reference-25-reports-publications.svg`      |
| 17           | Projects, teams and permissions      | Role-aware project administration                                                                                                                                                                                                                                                   | `uwm-reference-26-project-team-permissions.svg`  |
| 18           | Profile, settings and help           | `/profile` plus reports, locations, notifications, preferences, help and about routes                                                                                                                                                                                               | `uwm-reference-27-profile-settings-help.svg`     |
| All relevant | Loading state                        | Any asynchronous list/detail surface                                                                                                                                                                                                                                                | `uwm-reference-28-loading.svg`                   |
| All relevant | Empty state                          | No result/no reading state                                                                                                                                                                                                                                                          | `uwm-reference-29-empty.svg`                     |
| All relevant | Error state                          | Recoverable source or operation failure                                                                                                                                                                                                                                             | `uwm-reference-30-error.svg`                     |
| All relevant | Permission state                     | Role-restricted record or action                                                                                                                                                                                                                                                    | `uwm-reference-31-permission.svg`                |

## Evidence-state convention

- **Measured** always carries source, time, unit and method/provenance context.
- **Modelled** carries model/version, assumptions and limitations; it is not a
  verified measurement or compliance claim.
- **Missing** remains missing; it is never substituted with a trend or status.
- **Unverified** remains visibly separate from laboratory or accepted QA data.

## Capability gaps carried by the references

- Scenario/model UI is marked pending because #1707 requires published owner
  operations before it can operate on authenticated stored records.
- The approved official-source reference marks STAC discovery as metadata. The
  connected `/map/radar` screen retrieves actual spatial samples from the
  published trusted host operation.
- Import/export/sharing is shown as a controlled workflow, not a completed
  transfer: draft PR #1703 documents that Projects has not yet materialized the
  required `createTrustedUwmHost` operation (Projects #131).

The owner-approved `Urban-Water-Monitor-Logo-Concept.png` is the source for
the `uwm-approved-logo-reference.png` full lockup used in every desktop
sidebar. Its separately preserved `uwm-approved-mark-reference.png` and
`uwm-approved-app-icon-reference.png` variants are design-reference assets
only; none is registered as runtime media or added to `design-assets.json`.
