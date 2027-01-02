# @ankhorage/templates

## 13.64.9

### Patch Changes

- 8370e14: Use the approved light sidebar color for the Acquisition target SVG so its existing branding media remains legible in both themes.

## 13.64.8

### Patch Changes

- 3ee4668: Update dependencies: `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/runtime`, `@ankhorage/zora`.

## 13.64.7

### Patch Changes

- 61c8fc6: Update dependencies: `@ankhorage/data-sources`, `@ankhorage/navigator`.

## 13.64.6

### Patch Changes

- 0e6d3d9: Update dependencies: `@ankhorage/doctor`, `@ankhorage/runtime`, `@ankhorage/zora`.

## 13.64.5

### Patch Changes

- 7253e37: Update dependencies: `@ankhorage/runtime`.

## 13.64.4

### Patch Changes

- bac6a78: Update dependencies: `@ankhorage/contracts`, `@ankhorage/runtime`.

## 13.64.3

### Patch Changes

- 9f58f27: Update dependencies: `@ankhorage/utility`.

## 13.64.2

### Patch Changes

- 58f27eb: Update dependencies: `@ankhorage/zora`.

## 13.64.1

### Patch Changes

- d5c7ab8: Update dependencies: `@ankhorage/navigator`.

## 13.64.0

### Minor Changes

- eca0a41: Connect the Urban Water Monitor event, bioassay, and BGI screens to the published Projects scenario and effect operations, preserving sourced inputs, scientific result states, and acknowledged estimate storage.

### Patch Changes

- c36e3b6: Acquisition: deploy with the Workers compatibility date 2026-12-31, which supports the trusted transport's redirect rejection, and omit the canton from provider searches when no canton or All cantons is selected.

## 13.63.0

### Minor Changes

- bc48a3b: Deliver the Acquisition search workspace: AppBar search with one responsive filter surface, one
  merged Zefix and LINDAS search by company name or UID, virtualized lists, and one master-detail route
  per flow with UID detail routes and AppBar back navigation. Branding is now "Acquisition".

## 13.62.3

### Patch Changes

- d89dd71: Update dependencies: `@ankhorage/zora`.

## 13.62.2

### Patch Changes

- 84fe41f: Update dependencies: `@ankhorage/navigator`.

## 13.62.1

### Patch Changes

- 247930a: Update dependencies: `@ankhorage/zora`.

## 13.62.0

### Minor Changes

- 1043a30: Author the canonical master-detail relationship of a manifest Stack. `createAnkhAuthoringConfiguration` projects the published `MasterDetailRelationship` structure with eligible sibling routes and the compact, medium and expanded presentations on the new `/ankh/navigation/master-detail` route, and `applyManifestMasterDetailMutation` persists it without changing routes, screens or other navigator members.

## 13.61.3

### Patch Changes

- 0ab4f9f: Update dependencies: `@ankhorage/navigator`.

## 13.61.2

### Patch Changes

- 5d10983: Update dependencies: `@ankhorage/data-sources`, `@ankhorage/doctor`, `@ankhorage/runtime`, `@ankhorage/zora`.

## 13.61.1

### Patch Changes

- b6f1dd4: Update dependencies: `@ankhorage/contracts`.

## 13.61.0

### Minor Changes

- a8ebdaf: Author federated searches and search continuations from an ordinary event-binding draft, and offer
  event targets and read sources only to capabilities whose `binding.bindableAs` permits them.

## 13.60.18

### Patch Changes

- 5437ba8: Update dependencies: `@ankhorage/zora`.

## 13.60.17

### Patch Changes

- da45fc7: Update dependencies: `@ankhorage/runtime`.

## 13.60.16

### Patch Changes

- 360031e: Update dependencies: `@ankhorage/data-sources`, `@ankhorage/runtime`.

## 13.60.15

### Patch Changes

- 1ae211a: Update dependencies: `@ankhorage/runtime`.

## 13.60.14

### Patch Changes

- cdf6e89: Update dependencies: `@ankhorage/zora`.

## 13.60.13

### Patch Changes

- d406ba0: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/utility`.

## 13.60.12

### Patch Changes

- ae2501f: Update dependencies: `@ankhorage/zora`.

## 13.60.11

### Patch Changes

- f78da59: Update dependencies: `@ankhorage/zora`.

## 13.60.10

### Patch Changes

- d0e5459: Update dependencies: `@ankhorage/data-sources`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/runtime`.

## 13.60.9

### Patch Changes

- d509a99: Update dependencies: `@ankhorage/zora`.
- e734900: Update dependencies: `@ankhorage/navigator`.

## 13.60.8

### Patch Changes

- 42e7845: Update dependencies: `@ankhorage/data-sources`.

## 13.60.7

### Patch Changes

- d8649c6: Update dependencies: `@ankhorage/runtime`.

## 13.60.6

### Patch Changes

- c02d321: Update dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`, `@ankhorage/doctor`, `@ankhorage/zora`.

## 13.60.5

### Patch Changes

- 2715b00: Update dependencies: `@ankhorage/navigator`.

## 13.60.4

### Patch Changes

- 7c168e4: Update dependencies: `@ankhorage/data-sources`, `@ankhorage/doctor`, `@ankhorage/runtime`.

## 13.60.3

### Patch Changes

- a77084f: Declare the Acquisition Production external request budget of 30 requests per minute and API, spaced at least two seconds apart.

## 13.60.2

### Patch Changes

- 9c755d5: Update dependencies: `@ankhorage/zora`.

## 13.60.1

### Patch Changes

- 30815ae: Configure Acquisition navigation colors for light and dark modes with canonical theme swatch references.

## 13.60.0

### Minor Changes

- c0d8f32: Declare the Acquisition local environment's Neon connection credential (`neon-database-url-development`) so Infra can provision its development tables.

## 13.59.8

### Patch Changes

- aa9caaf: Update dependencies: `@ankhorage/data-sources`, `@ankhorage/navigator`, `@ankhorage/runtime`, `@ankhorage/utility`, `@ankhorage/zora`.

## 13.59.7

### Patch Changes

- 7d67b87: Update dependencies: `@ankhorage/contracts`, `@ankhorage/runtime`.

## 13.59.6

### Patch Changes

- 20fa621: Update dependencies: `@ankhorage/contracts`.

## 13.59.5

### Patch Changes

- e34d674: Materialize the four Urban Water Monitor dataset destinations and the radar page at their navigation paths.

## 13.59.4

### Patch Changes

- 45d8bb9: Add Social Media Manager sign-in, signup, sign-out, and session-guarded workspace navigation using the published Auth and Navigator capabilities.

## 13.59.3

### Patch Changes

- 62e4865: Update dependencies: `@ankhorage/navigator`, `@ankhorage/zora`.

## 13.59.2

### Patch Changes

- d76ac0d: Update dependencies: `@ankhorage/runtime`, `@ankhorage/zora`.

## 13.59.1

### Patch Changes

- f94e531: Materialize Urban Water Monitor More destinations at their declared Expo Router paths.
- 3c95781: Persist and edit multiple Social Media Manager publication destinations, and route preview, publication, and scheduling to the selected destination.

## 13.59.0

### Minor Changes

- 9075936: Acquisition: guard the workspace behind sign-in, add sign-out, declare the production domain acquisition.ankhorage.com and add the violet sidebar artwork.

## 13.58.5

### Patch Changes

- 0a7b683: Update dependencies: `@ankhorage/data-sources`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/runtime`.

## 13.58.4

### Patch Changes

- 9f8cda0: Update dependencies: `@ankhorage/data-sources`.

## 13.58.3

### Patch Changes

- 60a23d6: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/runtime`, `@ankhorage/zora`.

## 13.58.2

### Patch Changes

- 6296af8: Update dependencies: `@ankhorage/data-sources`.

## 13.58.1

### Patch Changes

- d35d569: Compose the Acquisition screens closer to the approved workspace reference: page header, grouped
  filter bar, company header, Company Basics description list, two-column detail, icon contact links and
  a segmented call result, using published ZORA components.

## 13.58.0

### Minor Changes

- 1a5ad9b: Show authenticated Urban Water Monitor project, environment and authorized roles from the published Projects host context during onboarding and in profile access. Keep More and Activity in the adaptive navigation at their generated Expo Router paths.

## 13.57.0

### Minor Changes

- 421439f: Connect the Urban Water Monitor scientific metadata screen to the published external JSON import operation and show per-record reconciliation outcomes.

## 13.56.2

### Patch Changes

- ec32026: Update dependencies: `@ankhorage/runtime`.

## 13.56.1

### Patch Changes

- 2e878a5: Connect Urban Water Monitor sign-in and sign-out to confirmed Supabase Auth results, and remove demonstration identity claims from More.
- da337ca: Update dependencies: `@ankhorage/contracts`.

## 13.56.0

### Minor Changes

- cedb3bd: Apply the approved Urban Water Monitor branding and responsive navigation to its app manifest.

## 13.55.0

### Minor Changes

- 1a633cc: Connect confirmed BAFU Hydrology, SwissMetNet, and supported Datalakes observation selections to the published Projects source recording operation.

## 13.54.2

### Patch Changes

- 7583eef: Update dependencies: `@ankhorage/runtime`.

## 13.54.1

### Patch Changes

- b7ef124: Update dependencies: `@ankhorage/data-sources`.

## 13.54.0

### Minor Changes

- 8d8ec70: Connect Urban Water Monitor official-source screens to the published Projects retrieval and NAWA Trend recording capabilities. Add bounded provider selections, classified results with provenance, and explicit confirmation for recording the reviewed NAWA selection through the existing host transport.

## 13.53.1

### Patch Changes

- b9d0608: Update dependencies: `@ankhorage/data-sources`.

## 13.53.0

### Minor Changes

- 9813b40: Expose the published scientific metadata exchange in the Urban Water Monitor Data exchange workflow, including scoped selection, owner completeness results, and linked record views.

### Patch Changes

- 826c776: Apply the approved Social Media Manager workspace composition, including released Calendar presentation controls and responsive queue/detail placement.

## 13.52.0

### Minor Changes

- 2ecc2c3: Connect Urban Water Monitor to the published radar retrieval and recording capabilities, display spatially sampled precipitation with provenance and status, and classify STAC radar discovery as metadata.

## 13.51.2

### Patch Changes

- 3967483: Keep Social Media Manager publication projections and editor lifecycle consistent after scheduling and approval. Open eligible Calendar and queue selections in the shared autosaved composer while retaining the immutable scheduled revision and host-owned approval rules.

## 13.51.1

### Patch Changes

- 1997d31: Update dependencies: `@ankhorage/data-sources`, `@ankhorage/doctor`.

## 13.51.0

### Minor Changes

- 85a28ab: Compose the Urban Water Monitor's scientific data, event, catchment, sampling, laboratory and data-exchange features into its portable manifest.

## 13.50.0

### Minor Changes

- 353c51f: Expose published ZORA Structure presentation variants through the authoring configuration while preserving owner hints, bindings, and default layouts.

## 13.49.11

### Patch Changes

- 3c4274b: Update dependencies: `@ankhorage/contracts`.

## 13.49.10

### Patch Changes

- 49c20e1: Update dependencies: `@ankhorage/runtime`.
- fd0ed34: Keep template unit tests compatible with event collection invocation targets from Contracts 31.8.0 by narrowing capability invocations structurally.

## 13.49.9

### Patch Changes

- cb484df: Update dependencies: `@ankhorage/navigator`.
- 3829cf0: Update dependencies: `@ankhorage/navigator`.

## 13.49.8

### Patch Changes

- 136a4b2: Update dependencies: `@ankhorage/runtime`.

## 13.49.7

### Patch Changes

- 3ddc0b0: Update dependencies: `@ankhorage/data-sources`.

## 13.49.6

### Patch Changes

- 3912f40: Render authoring screen-browser list and card-pile presentations responsively without fixed-height frames.

## 13.49.5

### Patch Changes

- 961f343: Update dependencies: `@ankhorage/navigator`.

## 13.49.4

### Patch Changes

- a4b3795: Update dependencies: `@ankhorage/runtime`.

## 13.49.3

### Patch Changes

- 99c6df7: Update dependencies: `@ankhorage/data-sources`.

## 13.49.2

### Patch Changes

- a9da5d2: Update dependencies: `@ankhorage/runtime`.

## 13.49.1

### Patch Changes

- d1e4f80: Update dependencies: `@ankhorage/data-sources`.

## 13.49.0

### Minor Changes

- 2a4cc21: Add published pure rules for calibrated bioassay effect estimates and comparable BGI influent/effluent measurements.
- c4c85d6: Add the versioned Urban Water Monitor scientific metadata exchange profile and portable scientific context model.

## 13.48.0

### Minor Changes

- 748bdbe: Add reproducible Urban Water Monitor pollutant-load and changed precipitation-event scenario rules with explicit units, uncertainty bounds, BGI assumptions and provenance.

## 13.47.6

### Patch Changes

- 17eb645: Add glyphosate to the Urban Water Monitor starter substance catalog.

## 13.47.5

### Patch Changes

- a2f0c44: Render the Social Media Manager workspace composition through published ZORA layout props and record every approved reference-to-manifest mapping.

## 13.47.4

### Patch Changes

- 9eff778: Update dependencies: `@ankhorage/data-sources`.

## 13.47.3

### Patch Changes

- 8ea074e: Align Social Media Manager publication controls with the approved workspace presentation and
  complete its bundled visual asset inventory.

## 13.47.2

### Patch Changes

- 95eb749: Update dependencies: `@ankhorage/navigator`.

## 13.47.1

### Patch Changes

- e39c471: Update dependencies: `@ankhorage/contracts`.

## 13.47.0

### Minor Changes

- 0b2fe37: Add the Urban Water Monitor substance library and laboratory screens, bindings and routes for later
  composition: manual results, CSV/XLSX import, bioassays, QA/QC reviews, documented reference values
  and private source file upload and download through the trusted host operations. Record ids and
  receipt times are now server-generated and audit actors come from the host. The shipped template
  manifest is unchanged.

### Patch Changes

- d5a3bea: Update dependencies: `@ankhorage/runtime`.

## 13.46.2

### Patch Changes

- f03792c: Keep template catalog generation owned by Templates after the managed ZORA designer skill is removed.

## 13.46.1

### Patch Changes

- 6857e3f: Update dependencies: `@ankhorage/data-sources`.

## 13.46.0

### Minor Changes

- e46c97f: Assign, change and remove media references on instance media properties such as `Image.source`:
  `updateManifestUiNodeProperty` accepts a compatible `{ mediaId }` or `null`, and the authoring
  configuration offers one direct `instancePropertyUpdate` action per compatible asset.
  `collectMediaAssetUsages` reports references inside data bindings as `kind: 'binding'`, so
  `removeMediaAsset` no longer deletes an asset a binding references.

## 13.45.0

### Minor Changes

- d6002d2: Social Media Manager: compose the approved indigo/lavender workspace (narrow single-column tables, Calendar side panel, composer and approval surfaces, channel and More summaries, More children that return through navigation history, or to More without one) and let users delete a draft through `projects.social.drafts.delete` after confirmation.

## 13.44.0

### Minor Changes

- b216969: Add Urban Water Monitor scientific sampling screens, bindings and routes for later composition:
  campaign planning, samples, passive samplers, continuous sensor readings, field notes and chain of
  custody. Codes can be scanned or typed, and photos and files are uploaded privately through
  the published
  `projects.uwm.files.upload` host operation, which the composing application declares. Record `id` and `ingested_at` are now server-generated, so the database
  operations reject client values. Sampling tasks gain an optional `method`; sampler deployments and
  retrievals gain an optional `calibration` object. `@ankhorage/contracts`, `@ankhorage/navigator`, `@ankhorage/runtime` and `@ankhorage/zora` are
  updated to their current releases.

## 13.43.0

### Minor Changes

- 9fe7d9a: Add Urban Water Monitor data exchange: dataset version, share and publication collections, and
  composable screens that upload and download files through the trusted host, create dataset versions,
  shares and publications, and export visible records as CSV or XLSX in raw or normalized form.

## 13.42.0

### Minor Changes

- 7622832: Add Urban Water Monitor event monitoring as feature-local rules, screens, bindings and routes for later
  composition. Export the rules as `uwmEventRules` for the authorized host of `@ankhorage/projects`, and
  bind its candidate, evidence and measurement comparison operations, including saving event candidates
  and interpretations.

## 13.41.1

### Patch Changes

- d0582e7: Update dependencies: `@ankhorage/runtime`.

## 13.41.0

### Minor Changes

- 4e51825: Add feature-local Urban Water Monitor catchment, infrastructure and paired BGI sampling screens
  with published ZORA Map and chart bindings, explicit comparison preconditions and groundwater
  displacement caution. Supplied catchment, drainage and infrastructure geometries are drawn as
  transparent Map polygons and polylines, with modelled geometry kept distinct from recorded geometry.

## 13.40.3

### Patch Changes

- e319252: Update dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`, `@ankhorage/navigator`, `@ankhorage/runtime`, `@ankhorage/zora`.

## 13.40.2

### Patch Changes

- d0b7c41: Update dependencies: `@ankhorage/runtime`, `@ankhorage/utility`, `@ankhorage/zora`.

## 13.40.1

### Patch Changes

- 27a9a2c: Complete Social Media Manager design evidence for the existing onboarding, approvals, composer,
  Audit, Automation, and compact More states.
- 4279543: Keep Social Media Manager publication selections and mutation refreshes aligned with authoritative host projections.
- b2d6da4: Update dependencies: `@ankhorage/zora`.

## 13.40.0

### Minor Changes

- 2a05628: Complete the Urban Water Monitor Dashboard and Map to the original design: a gradient health ring with derived demo figures, recent activity, a searchable and filterable Map with registered marker artwork, a selected-site card with recenter, and one evidence screen per site. Requires the released `@ankhorage/zora` 36.7.1 portable marker media; native hosts load the marker images through Expo Runtime 11.3.1 or newer.

## 13.39.3

### Patch Changes

- 13302d6: Update dependencies: `@ankhorage/data-sources`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 13.39.2

### Patch Changes

- 73a2b97: Update dependencies: `@ankhorage/runtime`.
- 4bbcddc: Update dependencies: `@ankhorage/zora`.

## 13.39.1

### Patch Changes

- e026a50: Update dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`, `@ankhorage/runtime`, `@ankhorage/zora`.

## 13.39.0

### Minor Changes

- fc251c9: Expose official Urban Water Monitor environmental source descriptors and composition bindings.

## 13.38.0

### Minor Changes

- b1ccb2d: Add the host-selectable ZORA card-pile screen browser presentation.

### Patch Changes

- b9a0b83: Update dependencies: `@ankhorage/data-sources`.

## 13.37.2

### Patch Changes

- 3a22df2: Update dependencies: `@ankhorage/zora`.

## 13.37.1

### Patch Changes

- 874cd99: Repair the Social Media Manager approval and publication lifecycle. The approval inbox lists every request the host still reports as pending, including scheduled ones, and shows the pinned title, caption, media, destination and revision. Approve and Reject disappear once a decision is recorded. The publishing queue and history show the approval decision separately from publication progress, and only confirmed publications are listed as published.

## 13.37.0

### Minor Changes

- 111c3cf: Complete the Urban Water Monitor Events, Campaigns, Field Capture, Results and Profile screens from
  the approved design, with real local filtering, navigation, form state, photo collection, review and
  local queueing, results controls and profile destinations. Adds separate photo and SVG assets.

## 13.36.0

### Minor Changes

- 37925cf: Declare the Urban Water Monitor scientific data model as a portable database and internal REST
  specification. No screen consumes it yet and nothing is provisioned.

## 13.35.6

### Patch Changes

- 7dbfd28: Update dependencies: `@ankhorage/runtime`, `@ankhorage/zora`.

## 13.35.5

### Patch Changes

- a2e282c: Update dependencies: `@ankhorage/runtime`.

## 13.35.4

### Patch Changes

- d60cd28: Update dependencies: `@ankhorage/zora`.
- 416adcd: Repair Social Media Manager onboarding and Channels. Connection status, account details and available actions now come from the host connection list. Connections are shown as provider accounts, local test accounts or unknown origin, following the Projects 2.0.0 connection provenance contract. A local test account can be added inside the app when the trusted host issues its local fixture authorization; a provider authorization is never completed by the app.

## 13.35.3

### Patch Changes

- dd1a61d: Social Media Manager: give the workspace header a layered workspace symbol, lay out the compact More
  header and destinations like the approved reference, and draw the sidebar artwork for the full-height
  sidebar.

## 13.35.2

### Patch Changes

- a0c3571: Repair the Social Media Manager composer and asset usage: channel and destination choices are
  buttons that show the selection, the composer is grouped into caption, media, preview and
  publication sections, the Content list is re-read after successful draft writes, and the asset
  library offers "Create new post" or attaching to the named open draft.

## 13.35.1

### Patch Changes

- 21dabab: Show Runtime's failure message in the media pool when a host operation, such as a device import or a replacement, fails.

## 13.35.0

### Minor Changes

- 3cfb0b7: Social Media Manager: the Analytics screen now selects an owned account, destination or published post, reads provider-native metric availability and retrieves observations for a chosen reporting window through the Projects analytics operations.

## 13.34.2

### Patch Changes

- 20576e0: Update dependencies: `@ankhorage/navigator`.

## 13.34.1

### Patch Changes

- 37234be: Update dependencies: `@ankhorage/doctor`, `@ankhorage/zora`.

## 13.34.0

### Minor Changes

- 8455729: Extend the canonical media pool with device import, stored-asset replacement and storage previews.
  Hosts opt in with the `mediaImport` and `mediaReplace` capabilities and supply resolved preview URIs
  through `mediaUris`; without them the controls stay explicitly unavailable.

### Patch Changes

- 3697173: Update dependencies: `@ankhorage/zora`.
- a1065b7: Update dependencies: `@ankhorage/navigator`.
- 3b2c715: Update dependencies: `@ankhorage/contracts`.
- 0732d51: Update dependencies: `@ankhorage/runtime`.
- 8c7a305: Update dependencies: `@ankhorage/navigator`.
- ee990d3: Update dependencies: `@ankhorage/runtime`.
- ae26d09: Update dependencies: `@ankhorage/data-sources`.
- d706d87: Update dependencies: `@ankhorage/doctor`, `@ankhorage/runtime`, `@ankhorage/zora`.
- 5d16605: Update dependencies: `@ankhorage/runtime`.
- 9b48ab7: Update dependencies: `@ankhorage/zora`.
- bb4b4a4: Update dependencies: `@ankhorage/runtime`.
- 9232e62: Update dependencies: `@ankhorage/capability`.

## 13.33.0

### Minor Changes

- dcc0e1f: PropBinding drafts can switch between the Contracts binding expression forms through ZORA union
  choices, including nested expressions, lifecycle values and literal value types. Capability sources
  come from the host's `bindingCapabilities`, and state sources from the new optional
  `authoringInputs.stateSources`. A draft keeps a source it already reads but cannot introduce one the
  host does not offer. Requires `@ankhorage/zora` 36.1.0.

### Patch Changes

- 6728dfe: Update dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`, `@ankhorage/zora`.

## 13.32.11

### Patch Changes

- 635168a: Update dependencies: `@ankhorage/zora`.

## 13.32.10

### Patch Changes

- a2f5d6b: Update dependencies: `@ankhorage/runtime`.

## 13.32.9

### Patch Changes

- 345e4cb: Update dependencies: `@ankhorage/runtime`.

## 13.32.8

### Patch Changes

- 5f0c30b: Update dependencies: `@ankhorage/contracts`, `@ankhorage/zora`.

## 13.32.7

### Patch Changes

- d1defec: Update dependencies: `@ankhorage/navigator`.

## 13.32.6

### Patch Changes

- 4260b22: Update dependencies: `@ankhorage/navigator`.

## 13.32.5

### Patch Changes

- fe87c68: Update dependencies: `@ankhorage/data-sources`.

## 13.32.4

### Patch Changes

- 0f8b21d: The `vertical-list` screen browser presentation now renders compact cards with the screen title, ID and actions, without the description, and wraps the actions inside the card in narrow editor panels.

## 13.32.3

### Patch Changes

- d82e6a2: Social Media Manager: activating a Calendar post or Publishing queue entry now shows its publication details, post details list every publication attempt of the post, and Publishing history shows readable statuses and local date and time.

## 13.32.2

### Patch Changes

- 8bec0b4: Social Media Manager: show the real publication status after submitting a post, lead from Awaiting approval to the matching run in Approvals, clarify the composer’s publishing choice, grouping, and copy, and block a repeated request for an unchanged revision while its run can still publish.
- e45d32b: Social Media Manager: selecting a library asset now loads its details and authenticated preview from
  the single selection event, so Runtime single-flight no longer drops them and Use in post is reachable.
  The detail panel reports loading and failed reads.

## 13.32.1

### Patch Changes

- 3283354: Update dependencies: `@ankhorage/zora`.

## 13.32.0

### Minor Changes

- 9349558: Add an opt-in `screenBrowserPresentation: 'vertical-list'` input to
  `createAnkhAuthoringConfiguration`, which stacks the screen browser cards vertically from the `md`
  breakpoint for narrow editor side panels. The default ContentRail and the compact Carousel are
  unchanged.

## 13.31.0

### Minor Changes

- 27d959a: Color authoring offers the forms a `colorDomain` allows (role, paint, opaque HEX, swatch reference) through ZORA's presentation choices, each with a valid initial value.

  Theme mutations, instance property updates and node insertion or moves are now rejected with the new `invalid-color-reference` diagnostic code when they would leave a component swatch reference unresolved in its applicable theme and mode. Nothing is applied or removed automatically, and references that were already invalid do not block unrelated edits.

## 13.30.3

### Patch Changes

- 61c3f2b: Social Media Manager presents the authoritative publication data in the Content Hub, Publishing
  Queue, Calendar and approval inbox: Calendar events are read with their authenticated media, tables
  show readable provider and status names and workspace-local date and time, and approvals follow the
  publication run status.

## 13.30.2

### Patch Changes

- 72dd3c9: Update dependencies: `@ankhorage/data-sources`, `@ankhorage/zora`.

## 13.30.1

### Patch Changes

- b816171: Update dependencies: `@ankhorage/contracts`.

## 13.30.0

### Minor Changes

- 0cd8acd: Author the shared color model of Contracts 30.2.0 and ZORA 35.0.1.

  - Theme authoring edits `ThemeConfig.colors`: definitions with the color picker, generated or manual
    light and dark role mappings, and swatch references with alpha. The `theme-colors` screen also
    shows an existing color configuration.
  - Instance color properties are edited and validated against their published `colorDomain`,
    including the status colors of `Timeline` items.
  - Component recipe colors accept a role or a swatch reference.
  - Pass `theme` to `applyAnkhAuthoringDraftMutation` to accept swatch references in property drafts.
  - `updateManifestUiNodeProperty` resolves swatch references against the manifest's active theme.

## 13.29.11

### Patch Changes

- d705c11: Update dependencies: `@ankhorage/navigator`.

## 13.29.10

### Patch Changes

- 109182b: Update dependencies: `@ankhorage/runtime`.

## 13.29.9

### Patch Changes

- 4276c12: Show Social Media Manager publications scheduled at any hour in the Calendar day and week views.

## 13.29.8

### Patch Changes

- f967e63: Update dependencies: `@ankhorage/navigator`.

## 13.29.7

### Patch Changes

- 84cdbf6: Update dependencies: `@ankhorage/runtime`.

## 13.29.6

### Patch Changes

- 12e7dfc: Update dependencies: `@ankhorage/data-sources`.

## 13.29.5

### Patch Changes

- c6398da: Update dependencies: `@ankhorage/data-sources`.

## 13.29.4

### Patch Changes

- ccfa31a: Keep component recipe projection and editing working when ZORA cannot compile the theme. Only the
  token fields turn read-only, with the compilation error as the reason.

## 13.29.3

### Patch Changes

- 626e5ae: Update dependencies: `@ankhorage/navigator`.

## 13.29.2

### Patch Changes

- a8c5a76: Update dependencies: `@ankhorage/runtime`.

## 13.29.1

### Patch Changes

- 8d8cdd5: Update dependencies: `@ankhorage/runtime`.

## 13.29.0

### Minor Changes

- 3c2b1ee: Autosave Social Media Manager posts. The first meaningful edit creates a host draft and later edits
  update the same draft in one write sequence, with truthful Saving, Saved and Save failed feedback.
  Preview, publish, schedule, New post and opening another draft wait for pending writes. The Save
  draft button is removed, and draft writes now send the request body the Projects host accepts.
  Requires `@ankhorage/runtime` 6.8.4 or newer.

## 13.28.0

### Minor Changes

- f171228: Add `createAnkhLayerTree`, a manifest-driven layer tree composed from the ZORA `TreeView`. It shows
  default children, named slots and repeat empty states under their canonical node identities, keeps
  selection and expansion host-controlled, and offers authorized move up, move down and remove controls
  that submit the published manifest mutation inputs. Requires `@ankhorage/zora` 33.12.0.
- 3cd1fba: Present the `/ankh/screens` registry as a screen browser: one card per screen, in a ContentRail from the `md` breakpoint and a Carousel below it. The browser replaces the read-only registry field projection.

  `createAnkhAuthoringConfiguration` accepts a new `screenSelection` capability and request context, offered on each card. Cards also offer removal when `mutationCapabilities.screenRemove` and `mutationContext` are supplied.

- c7a6804: Card `padding` and `radius` recipe overrides are editable. Their selectable token references come
  from the compiled theme through ZORA 33.12.0, so inherited and authored tokens are both offered, and
  the reference is persisted rather than its value. Token families without options stay read-only.
  `listComponentRecipeDescriptors` accepts the theme to resolve those references against. A persisted
  `padding` or `radius` override that names no token of its theme is left unchanged and can be replaced
  or removed in the recipe screen; setting such a reference is rejected.

### Patch Changes

- 270b29f: Update dependencies: `@ankhorage/color-theory` and `@ankhorage/zora`. Both now share the color-theory 0.5
  color contracts, which fixes the incompatible `HexColor` types when ZORA 33.12 is installed.
- cbc8646: Update dependencies: `@ankhorage/data-sources`.
- 4c5482f: Update dependencies: `@ankhorage/runtime`.
- 8e4f3de: Update dependencies: `@ankhorage/runtime`.
- fe05651: Update dependencies: `@ankhorage/navigator`.
- 7043a04: Update dependencies: `@ankhorage/navigator`.
- d06a6d9: Update dependencies: `@ankhorage/runtime`.
- b0fab0a: Update dependencies: `@ankhorage/data-sources`.
- f468572: Social Media Manager schedules posts with a local date, time, and the selected workspace time zone
  instead of treating the chosen wall time as UTC. The Calendar uses the same zone.
  Rejected schedules explain the host-declared local time errors, and other failures keep the generic
  message. Requires `@ankhorage/runtime` 6.8.0 or newer.

## 13.27.0

### Minor Changes

- 7d7f9af: Create blank screens from the `/ankh/screens` authoring configuration. A host that supplies
  `screenDraft`, the `screenCreate` mutation capability and a mutation context gets generic ZORA
  controls for screen ID, name and root node ID. Draft edits are applied with
  `applyAnkhScreenDraftMutation`, and the separate submission carries the exact
  `CreateBlankScreenInput` request for the host to apply with `createScreen`. Publishes the
  `templates.manifest.screen.create` capability.
- 9bfcebf: Add `createAnkhComponentPicker`, a manifest-driven searchable component picker that submits
  `InsertManifestUiNodeInput` through a host-supplied capability.

## 13.26.0

### Minor Changes

- 89cd5bb: Author the declared input fields of the selected capability in the canonical event-binding draft.
  Runtime `inputFields` metadata narrows `target.input` in the descriptor shared by the authoring
  projection and `applyAnkhAuthoringDraftMutation`. String, number and boolean fields are edited as
  literals; other types are named as having no typed editor, and existing expressions are kept.

### Patch Changes

- e6f4dac: Update dependencies: `@ankhorage/contracts`.

## 13.25.2

### Patch Changes

- 17ade97: Update dependencies: `@ankhorage/runtime`.

## 13.25.1

### Patch Changes

- 2c410f8: Update dependencies: `@ankhorage/structure`.

## 13.25.0

### Minor Changes

- 5d44419: Add a component picker catalog, blueprint-based UiNode construction and blank screen creation: `createComponentPickerCatalog`, `createComponentNode`, `createBlankScreenSpec` and `createScreen`.

## 13.24.0

### Minor Changes

- f46cbb0: Add `insertManifestUiNode`, `moveManifestUiNode` and `removeManifestUiNode` immutable manifest UI
  tree operations. Node resolution, property updates, media usage collection and component validation
  now also cover nodes inside named slots.

## 13.23.1

### Patch Changes

- 2fd29ef: Update dependencies: `@ankhorage/contracts`.

## 13.23.0

### Minor Changes

- 11de15f: Add component recipe authoring from the published ZORA theme recipe metadata: `listComponentRecipeDescriptors`, the `componentRecipeName` authoring input for `/ankh/theme/components/:recipeName`, and validated `recipes.components` theme mutations. Authoring configuration no longer throws for themes that already have recipe overrides.

### Patch Changes

- 65a773f: Update dependencies: `@ankhorage/runtime`.

## 13.22.5

### Patch Changes

- 2294658: Update dependencies: `@ankhorage/runtime`.

## 13.22.4

### Patch Changes

- 5f04eb6: Update dependencies: `@ankhorage/zora`.

## 13.22.3

### Patch Changes

- 4d40740: Update dependencies: `@ankhorage/zora`.

## 13.22.2

### Patch Changes

- 11476b3: Update dependencies: `@ankhorage/runtime`.

## 13.22.1

### Patch Changes

- 3f987db: Update dependencies: `@ankhorage/data-sources`.

## 13.22.0

### Minor Changes

- ca60038: Complete the screen-detail mutation contract. Screen metadata and requirement projections now emit
  `screenId`, `pathPrefix` and the host mutation context, and `createManifestScreenMutationInput` with
  `applyManifestScreenMutation` apply those requests through the existing screen operations.

  Screen-detail projections are now read-only unless the host supplies both the mutation capability and
  `mutationContext`. Screen identity is read-only.

## 13.21.5

### Patch Changes

- c4c3340: Update dependencies: `@ankhorage/zora`.
- 8501b69: Update dependencies: `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/runtime`, `@ankhorage/zora`.

## 13.21.4

### Patch Changes

- 4f6a1d3: Update dependencies: `@ankhorage/runtime`.

## 13.21.3

### Patch Changes

- 250ec39: Update dependencies: `@ankhorage/contracts`.

## 13.21.2

### Patch Changes

- 2a7e7ad: Update dependencies: `@ankhorage/navigator`.

## 13.21.1

### Patch Changes

- 21a8931: Update dependencies: `@ankhorage/data-sources`, `@ankhorage/navigator`, `@ankhorage/runtime`, `@ankhorage/structure`, `@ankhorage/zora`.

## 13.21.0

### Minor Changes

- efc3e27: Add host-authorized URL media registration and unused media entry removal to the Ankh Media Pool: `registerUrlMediaAsset`, `applyAnkhMediaDraftMutation`, the `mediaDraft` configuration input, and the `templates.manifest.media.url.register` and `templates.manifest.media.remove` capabilities. The media pool stays read-only unless the host supplies the capability and mutation context.

## 13.20.5

### Patch Changes

- 339f42e: Update dependencies: `@ankhorage/navigator`.

## 13.20.4

### Patch Changes

- 7114943: Update dependencies: `@ankhorage/contracts`.

## 13.20.3

### Patch Changes

- eb1fd55: Reject values outside the published `enum` list when updating a `string` instance property, such as `Select.labelWeight`.

## 13.20.2

### Patch Changes

- c62914b: Fix the Social Media Manager asset library: list media before the search is initialized or after it is cleared, keep library uploads from changing draft media, show scoped upload progress, success and failure, and compose the filter row, media grid and selected-asset detail for wide and compact layouts.
- 8c18c6c: Social Media Manager: show the app title instead of the Flow product branding, run the workspace header edge to edge, widen Approvals, and remove the hard bottom edge of the sidebar artwork.
- c05a202: Update dependencies: `@ankhorage/runtime`.
- ee1e9c7: Repair the Social Media Manager post editor: keep the in-progress post when using assets, restore saved
  drafts with their destination, save incomplete drafts with empty media and destinations, choose between
  Publish now and Schedule for later, block preview and publication of unsaved revisions, and show failed
  and pending-approval requests.

## 13.20.1

### Patch Changes

- 394e223: Update dependencies: `@ankhorage/data-sources`.

## 13.20.0

### Minor Changes

- 7a8de4f: `/ankh` property controls and `applyAnkhAuthoringDraftMutation` now support instance-authorable enum properties such as `Heading.level`, limited to the members declared by ZORA component metadata and preserving their literal type.

### Patch Changes

- 086d8b5: Update dependencies: `@ankhorage/navigator`.

## 13.19.0

### Minor Changes

- ee3eb38: `updateManifestUiNodeProperty` now updates instance-authorable enum properties, accepting only the exact members declared by ZORA component metadata and preserving their literal type.
- 058081a: Compose `/ankh` property and binding controls for the selected node from published ZORA component metadata, Contracts descriptors and Runtime binding metadata. Hosts supply `authoringInputs` (screen identity, draft state and capability catalogs); drafts are submitted through the existing operation-specific mutation requests. Hosts apply the emitted draft mutations with `applyAnkhAuthoringDraftMutation`, which uses the same descriptors as the controls. The configuration now reports each control in `authoringInputs`.

### Patch Changes

- d4b422e: Update dependencies: `@ankhorage/runtime`.

## 13.18.1

### Patch Changes

- 5f52cf7: Update dependencies: `@ankhorage/contracts`.

## 13.18.0

### Minor Changes

- 469b3ef: Complete the portable Theme authoring mutation contract. Theme projections now emit host context, canonical `themeId` and a ThemeConfig `pathPrefix`; `createManifestThemeMutationInput` turns that request into `applyManifestThemeMutation` input. Theme editing now requires both `mutationCapabilities.theme` and `mutationContext`, and theme identity and recipes stay read-only.

## 13.17.2

### Patch Changes

- 56702a3: Compose the Social Media Manager Content Hub editor with labelled fields, host-backed image upload and selection, UTC date and time pickers, and provider media preview.

## 13.17.1

### Patch Changes

- d069ae2: Update dependencies: `@ankhorage/zora`.

## 13.17.0

### Minor Changes

- 8148d3f: Add a manifest-derived, read-only Media Pool to canonical Ankh authoring configuration when its owner supplies the application manifest.

## 13.16.0

### Minor Changes

- 96a22cf: Add the manifest-specific ThemeConfig Structure mutation operation to the authoring API.

## 13.15.10

### Patch Changes

- 4c42609: Update dependencies: `@ankhorage/zora`.

## 13.15.9

### Patch Changes

- de84270: Render Social Media Manager asset thumbnails from authenticated host content and align the responsive media library with the approved upload and selection composition.

## 13.15.8

### Patch Changes

- a04c8df: Match the Social Media Manager workspace shell with the published Navigator and ZORA composition APIs.

## 13.15.7

### Patch Changes

- 25bec43: Update dependencies: `@ankhorage/runtime`.

## 13.15.6

### Patch Changes

- e5dc8a8: Update dependencies: `@ankhorage/zora`.

## 13.15.5

### Patch Changes

- 5caff91: Update dependencies: `@ankhorage/zora`.

## 13.15.4

### Patch Changes

- 9bbc455: Update dependencies: `@ankhorage/navigator`.

## 13.15.3

### Patch Changes

- bd1636a: Update dependencies: `@ankhorage/zora`.

## 13.15.2

### Patch Changes

- 01d15d5: Update dependencies: `@ankhorage/zora`.

## 13.15.1

### Patch Changes

- c14547e: Update dependencies: `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/runtime`.

## 13.15.0

### Minor Changes

- bccc3c7: Project supplied ThemeConfig sections into canonical `/ankh/theme` authoring screens.

## 13.14.6

### Patch Changes

- 0ef87ce: Update dependencies: `@ankhorage/contracts`.

## 13.14.5

### Patch Changes

- 7b8f315: Restore the Social Media Manager asset uploader's published Runtime transport workflow, project Projects-owned media names into the approved MediaExplorer, and report its operation state without inventing thumbnail URLs.

## 13.14.4

### Patch Changes

- 3306132: Update dependencies: `@ankhorage/zora`.

## 13.14.3

### Patch Changes

- 307dbd5: Update dependencies: `@ankhorage/zora`.

## 13.14.2

### Patch Changes

- f1afe90: Update dependencies: `@ankhorage/runtime`.

## 13.14.1

### Patch Changes

- d545a13: Update dependencies: `@ankhorage/data-sources`.

## 13.14.0

### Minor Changes

- 75da767: Compose host-contextual, operation-specific manifest authoring actions for the published `/ankh` configuration surfaces.

### Patch Changes

- 67bf4cb: Update dependencies: `@ankhorage/doctor`, `@ankhorage/navigator`.

## 13.13.2

### Patch Changes

- 6919e97: Update dependencies: `@ankhorage/doctor`, `@ankhorage/runtime`.

## 13.13.1

### Patch Changes

- 2b34ff6: Update dependencies: `@ankhorage/contracts`.

## 13.13.0

### Minor Changes

- bf98ab3: Unify the Social Media Manager Flow workspace navigation across responsive layouts.

## 13.12.7

### Patch Changes

- 576a1f2: Update dependencies: `@ankhorage/zora`.

## 13.12.6

### Patch Changes

- e71ffd8: Update dependencies: `@ankhorage/navigator`.

## 13.12.5

### Patch Changes

- c80032e: Update dependencies: `@ankhorage/zora`.

## 13.12.4

### Patch Changes

- 4abc50d: Update dependencies: `@ankhorage/runtime`.

## 13.12.3

### Patch Changes

- 7ca0f65: Update dependencies: `@ankhorage/data-sources`.
- 2af78da: Update dependencies: `@ankhorage/data-sources`.

## 13.12.2

### Patch Changes

- b8e847e: Add the responsive host-backed Channels workspace to the Social Media Manager template.

## 13.12.1

### Patch Changes

- c1f94a2: Update dependencies: `@ankhorage/navigator`, `@ankhorage/runtime`.

## 13.12.0

### Minor Changes

- 628f285: Project supplied screen registries, selected UI nodes, and binding registries through the published authoring configuration.

## 13.11.3

### Patch Changes

- 759906a: Update dependencies: `@ankhorage/contracts`.

## 13.11.2

### Patch Changes

- 482a125: Add the responsive Social Media Manager media library with authenticated upload, selection, preview, use, and delete bindings.
- d98ec21: Add the responsive Social Media Manager analytics dashboard with declarative ZORA metric, chart, and table empty states.

## 13.11.1

### Patch Changes

- 47f2bd8: Update dependencies: `@ankhorage/contracts`, `@ankhorage/runtime`.

## 13.11.0

### Minor Changes

- 5e732fb: Add the responsive Social Media Manager Content Hub and reusable post editor backed by host-owned draft revisions.
- 02a79d4: Publish canonical capability descriptors for existing immutable manifest screen, instance-property, and binding mutations. Execution remains exclusively host-authorized.

### Patch Changes

- dcce3b9: Update dependencies: `@ankhorage/runtime`.
- de91777: Update dependencies: `@ankhorage/data-sources`.
- c27dece: Update dependencies: `@ankhorage/navigator`.
- a2b10d4: Update dependencies: `@ankhorage/zora`.
- ca40522: Update dependencies: `@ankhorage/runtime`.
- 0de6a66: Update dependencies: `@ankhorage/navigator`.
- 5ad5a3b: Update dependencies: `@ankhorage/data-sources`.
- 34dd6c1: Update dependencies: `@ankhorage/zora`.

## 13.10.8

### Patch Changes

- 9392fbc: Update dependencies: `@ankhorage/zora`.

## 13.10.7

### Patch Changes

- b8e3527: Update dependencies: `@ankhorage/runtime`.

## 13.10.6

### Patch Changes

- d242a9f: Update dependencies: `@ankhorage/navigator`.

## 13.10.5

### Patch Changes

- 337b2e5: Update dependencies: `@ankhorage/data-sources`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/runtime`, `@ankhorage/zora`.

## 13.10.4

### Patch Changes

- 201872e: Update dependencies: `@ankhorage/contracts`.

## 13.10.3

### Patch Changes

- e414dfd: Update dependencies: `@ankhorage/contracts`.

## 13.10.2

### Patch Changes

- e10a602: Update dependencies: `@ankhorage/navigator`.

## 13.10.1

### Patch Changes

- 5362b26: Implement the responsive Social Media Manager Calendar and Publishing Queue with current ZORA Calendar event presentation, visible time range, and queue table bindings.

## 13.10.0

### Minor Changes

- e5912ae: Add a responsive, host-bound Social Media Manager approvals inbox with selected publication detail and approval controls.

## 13.9.5

### Patch Changes

- 7ca0537: Update dependencies: `@ankhorage/doctor`, `@ankhorage/runtime`.

## 13.9.4

### Patch Changes

- 15e56a6: Update dependencies: `@ankhorage/data-sources`, `@ankhorage/doctor`, `@ankhorage/runtime`.

## 13.9.3

### Patch Changes

- 40177a5: Update dependencies: `@ankhorage/contracts`.

## 13.9.2

### Patch Changes

- f7cfa2f: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/runtime`.

## 13.9.1

### Patch Changes

- 16218d8: Update dependencies: `@ankhorage/zora`.

## 13.9.0

### Minor Changes

- fa2d1a4: Add public search for published template catalog metadata.

### Patch Changes

- de88d81: Use the published OAuth contract types for the Google and Apple fixture definitions.
- b06bcf6: Update dependencies: `@ankhorage/data-sources`.
- 99489de: Update dependencies: `@ankhorage/navigator`.
- 3556ab8: Update dependencies: `@ankhorage/zora`.
- 2d87d28: Update dependencies: `@ankhorage/runtime`.
- a711280: Update dependencies: `@ankhorage/zora`.
- 6d50ff0: Update dependencies: `@ankhorage/data-sources`.
- c05d921: Update dependencies: `@ankhorage/runtime`.
- 314c909: Update dependencies: `@ankhorage/navigator`.
- 016712e: Update dependencies: `@ankhorage/runtime`.
- 1d9d7a5: Update dependencies: `@ankhorage/zora`.

## 13.8.0

### Minor Changes

- ec0595b: Add pure screen-registry and ordered event-binding mutations to the public manifest authoring API.

## 13.7.8

### Patch Changes

- be646c5: Update dependencies: `@ankhorage/zora`.

## 13.7.7

### Patch Changes

- b8fa0b4: Update dependencies: `@ankhorage/zora`.

## 13.7.6

### Patch Changes

- ca7351a: Update dependencies: `@ankhorage/navigator`, `@ankhorage/runtime`.

## 13.7.5

### Patch Changes

- 3dc8947: Update dependencies: `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/runtime`.

## 13.7.4

### Patch Changes

- 6a01bc5: Update dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/runtime`.

## 13.7.3

### Patch Changes

- 72b047e: Update dependencies: `@ankhorage/contracts`.

## 13.7.2

### Patch Changes

- 9797e80: Update dependencies: `@ankhorage/zora`.

## 13.7.1

### Patch Changes

- c8d1481: Update dependencies: `@ankhorage/navigator`.

## 13.7.0

### Minor Changes

- 8517a95: Compose the reusable `/ankh` authoring route configuration from canonical Contracts structures and ZORA projection, while marking owner-gated routes explicitly unavailable.

## 13.6.0

### Minor Changes

- 42b5321: Declare bounded LINDAS company discovery in the Acquisition template using verified FSO geographic identifiers, supported pagination, and the existing persistent Acquisition List flow.

## 13.5.39

### Patch Changes

- 7629fa3: Update dependencies: `@ankhorage/zora`.

## 13.5.38

### Patch Changes

- d472905: Update dependencies: `@ankhorage/runtime`.
- 65a28fa: Update dependencies: `@ankhorage/runtime`, `@ankhorage/zora`.

## 13.5.37

### Patch Changes

- c326ff4: Update dependencies: `@ankhorage/data-sources`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/runtime`, `@ankhorage/zora`.

## 13.5.36

### Patch Changes

- 023e720: Update dependencies: `@ankhorage/zora`.

## 13.5.35

### Patch Changes

- 1fa232b: Update dependencies: `@ankhorage/contracts`.

## 13.5.34

### Patch Changes

- 2f1967d: Fix the Reeda featured-book card and sample-reading action so React Native Web does not render nested buttons.

## 13.5.33

### Patch Changes

- 27f156d: Update dependencies: `@ankhorage/zora`.
- 18f2aca: Update dependencies: `@ankhorage/runtime`.

## 13.5.32

### Patch Changes

- edecbd5: Update dependencies: `@ankhorage/navigator`.

## 13.5.31

### Patch Changes

- 1612188: Update dependencies: `@ankhorage/data-sources`, `@ankhorage/doctor`, `@ankhorage/runtime`.

## 13.5.30

### Patch Changes

- f2fe34f: Update dependencies: `@ankhorage/contracts`.

## 13.5.29

### Patch Changes

- a45098e: Update dependencies: `@ankhorage/zora`.

## 13.5.28

### Patch Changes

- ec92955: Update dependencies: `@ankhorage/navigator`.

## 13.5.27

### Patch Changes

- c5b5793: Update dependencies: `@ankhorage/zora`.

## 13.5.26

### Patch Changes

- 387870c: Compose the Acquisition workspace with released responsive Navigator navigation, an AppBar branding slot, a Zefix legal-form Select bound through a generic project expression, and truthful Zefix-backed detail states. Declare the persistent Acquisition data model on one shared PostgreSQL data source with internal REST database operations, and add a separate Acquisition list screen that manages company status, follow-ups, conversation outcomes, website, notes, contact persons and chronological activities. Save statuses derive only from confirmed operation results. Contact Call and Email links bind `tel:` and `mailto:` to stored values through the published string expression and stay inactive when a value is missing. The persisted company list is a declarative repeat of rows showing the neutral company image and highlighting the selected company from the existing active-company state.
- 10d6092: Update dependencies: `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/runtime`.

## 13.5.25

### Patch Changes

- d202475: Update dependencies: `@ankhorage/data-sources`, `@ankhorage/runtime`.

## 13.5.24

### Patch Changes

- 1efb68a: Update dependencies: `@ankhorage/contracts`.

## 13.5.23

### Patch Changes

- 4258c13: Update dependencies: `@ankhorage/zora`.

## 13.5.22

### Patch Changes

- af98cbb: Update dependencies: `@ankhorage/runtime`.

## 13.5.21

### Patch Changes

- 240dbb9: Update dependencies: `@ankhorage/runtime`.

## 13.5.20

### Patch Changes

- 94f215c: Update dependencies: `@ankhorage/data-sources`.

## 13.5.19

### Patch Changes

- f2be239: Update dependencies: `@ankhorage/navigator`.

## 13.5.18

### Patch Changes

- 2e8b00b: Update dependencies: `@ankhorage/contracts`.

## 13.5.17

### Patch Changes

- 234edda: Update dependencies: `@ankhorage/runtime`.

## 13.5.16

### Patch Changes

- f94b32b: Update dependencies: `@ankhorage/contracts`.

## 13.5.15

### Patch Changes

- ab2a2b2: Update dependencies: `@ankhorage/navigator`.

## 13.5.14

### Patch Changes

- 43ef46d: Update dependencies: `@ankhorage/data-sources`.

## 13.5.13

### Patch Changes

- 667958c: Update dependencies: `@ankhorage/runtime`.

## 13.5.12

### Patch Changes

- 6747e39: Update dependencies: `@ankhorage/navigator`.

## 13.5.11

### Patch Changes

- 1d61233: Update dependencies: `@ankhorage/contracts`.

## 13.5.10

### Patch Changes

- db79344: Update dependencies: `@ankhorage/runtime`.

## 13.5.9

### Patch Changes

- f065166: Update dependencies: `@ankhorage/runtime`.

## 13.5.8

### Patch Changes

- f4a174d: Update dependencies: `@ankhorage/data-sources`.

## 13.5.7

### Patch Changes

- 37e1059: Update dependencies: `@ankhorage/contracts`.

## 13.5.6

### Patch Changes

- ae643c4: Update dependencies: `@ankhorage/runtime`.

## 13.5.5

### Patch Changes

- 5859020: Update dependencies: `@ankhorage/navigator`.

## 13.5.4

### Patch Changes

- fc167c3: Update dependencies: `@ankhorage/runtime`.

## 13.5.3

### Patch Changes

- 8d67a4f: Update dependencies: `@ankhorage/data-sources`.

## 13.5.2

### Patch Changes

- 4388f94: Update dependencies: `@ankhorage/contracts`.

## 13.5.1

### Patch Changes

- 4b850bc: Update dependencies: `@ankhorage/runtime`.

## 13.5.0

### Minor Changes

- 9ad9b01: Expose `upsertBindingProp`, `appendBindingEvent`, and `removeBindingProp` from the portable authoring entrypoint for immutable manifest binding mutations.

## 13.4.41

### Patch Changes

- a90966b: Update dependencies: `@ankhorage/runtime`.

## 13.4.40

### Patch Changes

- 705aeaf: Update dependencies: `@ankhorage/zora`.

## 13.4.39

### Patch Changes

- 4c6cc70: Update dependencies: `@ankhorage/zora`.

## 13.4.38

### Patch Changes

- 75d8bf5: Update dependencies: `@ankhorage/zora`.

## 13.4.37

### Patch Changes

- 5d239cc: Update dependencies: `@ankhorage/navigator`.

## 13.4.36

### Patch Changes

- c9d9534: Update dependencies: `@ankhorage/data-sources`.

## 13.4.35

### Patch Changes

- ea45815: Update dependencies: `@ankhorage/contracts`.

## 13.4.34

### Patch Changes

- 7e27dfc: Update dependencies: `@ankhorage/contracts`.

## 13.4.33

### Patch Changes

- f1b8298: Update dependencies: `@ankhorage/zora`.

## 13.4.32

### Patch Changes

- 9071ce0: Update dependencies: `@ankhorage/data-sources`.

## 13.4.31

### Patch Changes

- 1a7b921: Update dependencies: `@ankhorage/navigator`.

## 13.4.30

### Patch Changes

- b57b1c8: Update dependencies: `@ankhorage/zora`.

## 13.4.29

### Patch Changes

- a220260: Update dependencies: `@ankhorage/contracts`.

## 13.4.28

### Patch Changes

- 9572251: Update dependencies: `@ankhorage/data-sources`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/runtime`.

## 13.4.27

### Patch Changes

- 93acc99: Update dependencies: `@ankhorage/contracts`.

## 13.4.26

### Patch Changes

- 5ce3b10: Update dependencies: `@ankhorage/zora`.

## 13.4.25

### Patch Changes

- 6d9088d: Update dependencies: `@ankhorage/zora`.

## 13.4.24

### Patch Changes

- 488b759: Update dependencies: `@ankhorage/navigator`.

## 13.4.23

### Patch Changes

- 8a8109f: Update dependencies: `@ankhorage/zora`.

## 13.4.22

### Patch Changes

- 2afb572: Update dependencies: `@ankhorage/runtime`.

## 13.4.21

### Patch Changes

- 42b2bae: Update dependencies: `@ankhorage/data-sources`, `@ankhorage/doctor`, `@ankhorage/runtime`.

## 13.4.20

### Patch Changes

- 2a2a8d5: Update dependencies: `@ankhorage/contracts`.

## 13.4.19

### Patch Changes

- 5800d97: Update dependencies: `@ankhorage/runtime`.

## 13.4.18

### Patch Changes

- 3d14cdc: Update dependencies: `@ankhorage/navigator`.

## 13.4.17

### Patch Changes

- 452af6e: Update dependencies: `@ankhorage/data-sources`.

## 13.4.16

### Patch Changes

- efa48a9: Update dependencies: `@ankhorage/contracts`.

## 13.4.15

### Patch Changes

- b9836b8: Update dependencies: `@ankhorage/zora`.

## 13.4.14

### Patch Changes

- ca70797: Update dependencies: `@ankhorage/navigator`.

## 13.4.13

### Patch Changes

- 208eb0d: Update dependencies: `@ankhorage/zora`.

## 13.4.12

### Patch Changes

- daac2fd: Update dependencies: `@ankhorage/runtime`.

## 13.4.11

### Patch Changes

- 2cb1d45: Update dependencies: `@ankhorage/data-sources`.
- 8ffadbe: Update dependencies: `@ankhorage/runtime`.

## 13.4.10

### Patch Changes

- c473569: Update dependencies: `@ankhorage/zora`.

## 13.4.9

### Patch Changes

- cf0e049: Update dependencies: `@ankhorage/contracts`.

## 13.4.8

### Patch Changes

- 4b7dd0f: Update dependencies: `@ankhorage/runtime`.

## 13.4.7

### Patch Changes

- 9028098: Update dependencies: `@ankhorage/zora`.

## 13.4.6

### Patch Changes

- de52860: Update dependencies: `@ankhorage/zora`.

## 13.4.5

### Patch Changes

- fde7e75: Update dependencies: `@ankhorage/runtime`.

## 13.4.4

### Patch Changes

- 098c203: Update dependencies: `@ankhorage/runtime`.

## 13.4.3

### Patch Changes

- 0f9f7d0: Update dependencies: `@ankhorage/data-sources`.

## 13.4.2

### Patch Changes

- 27ca02d: Update dependencies: `@ankhorage/contracts`.

## 13.4.1

### Patch Changes

- 400b830: Update dependencies: `@ankhorage/zora`.

## 13.4.0

### Minor Changes

- 4b03a06: Replace the Urban Water Monitor static map image with the released ZORA `Map`, with filterable markers, marker selection, authored camera, and provenance-preserving selected-site details. Remove `appCategory` from the category theme seed to match the released ZORA theme contract.

### Patch Changes

- 4b03a06: Update dependencies: `@ankhorage/zora`.

## 13.3.4

### Patch Changes

- 56ad0d9: Update dependencies: `@ankhorage/navigator`.

## 13.3.3

### Patch Changes

- 74f542f: Update dependencies: `@ankhorage/runtime`.

## 13.3.2

### Patch Changes

- 67f7a05: Update dependencies: `@ankhorage/data-sources`.

## 13.3.1

### Patch Changes

- 282ded0: Update dependencies: `@ankhorage/contracts`.

## 13.3.0

### Minor Changes

- 2b364bd: Add pure manifest authoring operations for screen metadata, screen requirements, and the media registry, including reference-checked media removal.

## 13.2.15

### Patch Changes

- 7e25deb: Update dependencies: `@ankhorage/data-sources`.

## 13.2.14

### Patch Changes

- 66b7435: Update dependencies: `@ankhorage/utility`.

## 13.2.13

### Patch Changes

- 41d16f8: Update dependencies: `@ankhorage/utility`.

## 13.2.12

### Patch Changes

- 82e1cea: Update dependencies: `@ankhorage/runtime`.

## 13.2.11

### Patch Changes

- e24db03: Update dependencies: `@ankhorage/navigator`.

## 13.2.10

### Patch Changes

- d870507: Update dependencies: `@ankhorage/runtime`.

## 13.2.9

### Patch Changes

- c4e35b7: Update dependencies: `@ankhorage/contracts`.

## 13.2.8

### Patch Changes

- bd60963: Update dependencies: `@ankhorage/runtime`.

## 13.2.7

### Patch Changes

- 4000a38: Update dependencies: `@ankhorage/utility`.

## 13.2.6

### Patch Changes

- a63a8d1: Update dependencies: `@ankhorage/runtime`.

## 13.2.5

### Patch Changes

- b79aef2: Update dependencies: `@ankhorage/navigator`.

## 13.2.4

### Patch Changes

- 2d75b82: Update dependencies: `@ankhorage/navigator`.
- b60dd97: Update dependencies: `@ankhorage/contracts`.

## 13.2.3

### Patch Changes

- ef765be: Update dependencies: `@ankhorage/doctor`, `@ankhorage/paradox`, `@ankhorage/runtime`.
- 10d822b: Update dependencies: `@ankhorage/runtime`.

## 13.2.2

### Patch Changes

- e7c1dc7: Update dependencies: `@ankhorage/contracts`.

## 13.2.1

### Patch Changes

- 5d7f379: Update dependencies: `@ankhorage/zora`.

## 13.2.0

### Minor Changes

- 6d84f52: Connect the Reader template's library and discover filters and its home and discover searches to the sample catalogue through released Runtime bindings. Settings without a released effect stay disabled.

## 13.1.9

### Patch Changes

- da8e39b: Fix the standalone CLI truncating large piped stdout output.
- 6c6e96f: Update dependencies: `@ankhorage/zora`.

## 13.1.8

### Patch Changes

- 90691fa: Update dependencies: `@ankhorage/zora`.

## 13.1.7

### Patch Changes

- ab563f8: Update dependencies: `@ankhorage/zora`.

## 13.1.6

### Patch Changes

- fba6572: Update dependencies: `@ankhorage/zora`.
- 13ab071: Update dependencies: `@ankhorage/zora`.

## 13.1.5

### Patch Changes

- a9c743d: Update dependencies: `@ankhorage/runtime`.

## 13.1.4

### Patch Changes

- 5959bd5: Update dependencies: `@ankhorage/runtime`.

## 13.1.3

### Patch Changes

- 7371c01: Update dependencies: `@ankhorage/runtime`.

## 13.1.2

### Patch Changes

- 7739fcf: Update dependencies: `@ankhorage/navigator`.

## 13.1.1

### Patch Changes

- db1e233: Update dependencies: `@ankhorage/navigator`.

## 13.1.0

### Minor Changes

- 727e834: Finalize the Social Media Manager workspace as a ZORA dashboard whose Calendar receives two thirds of the wide layout beside the stacked composer, channels, media, and history that connects fixture providers, uploads media, saves drafts, previews, approves, publishes, schedules, cancels, and shows history and receipts through the released Social Manager host.

## 13.0.8

### Patch Changes

- 00912f8: Update dependencies: `@ankhorage/navigator`.

## 13.0.7

### Patch Changes

- f7b5051: Update dependencies: `@ankhorage/navigator`.

## 13.0.6

### Patch Changes

- e952de4: Update dependencies: `@ankhorage/paradox`, `@ankhorage/zora`.
- 3be9cca: Update dependencies: `@ankhorage/zora`.

## 13.0.5

### Patch Changes

- 0271046: Update dependencies: `@ankhorage/runtime`.

## 13.0.4

### Patch Changes

- 24be180: Update dependencies: `@ankhorage/zora`.

## 13.0.3

### Patch Changes

- 60e0dce: Update dependencies: `@ankhorage/runtime`.

## 13.0.2

### Patch Changes

- ab9ff13: Update dependencies: `@ankhorage/runtime`.

## 13.0.1

### Patch Changes

- d5d0624: Update dependencies: `@ankhorage/contracts`.

## 13.0.0

### Major Changes

- b7e7699: Remove the deprecated Templates tone-pair catalogue exports. Consume the canonical catalogue from Color Theory instead.

## 12.11.2

### Patch Changes

- 19ec317: Update dependencies: `@ankhorage/zora`.

## 12.11.1

### Patch Changes

- 6b402e9: Bind Acquisition company row activation and apply reactive local filters to UID search results.

## 12.11.0

### Minor Changes

- 007588b: Add the portable Social Media Manager template with Projects-hosted drafting, exact approval, scheduling, and honest provider integration boundaries.

## 12.10.9

### Patch Changes

- ceae93b: Update dependencies: `@ankhorage/runtime`.

## 12.10.8

### Patch Changes

- 78ced79: Update dependencies: `@ankhorage/navigator`.

## 12.10.7

### Patch Changes

- 6a0c7b7: Repair root ESM and NodeNext resolution for template revision materialization.

## 12.10.6

### Patch Changes

- c36bcd9: Update dependencies: `@ankhorage/runtime`.

## 12.10.5

### Patch Changes

- 0448ea0: Update dependencies: `@ankhorage/navigator`, `@ankhorage/runtime`, `@ankhorage/zora`.

## 12.10.4

### Patch Changes

- 7dafe10: Update dependencies: `@ankhorage/navigator`.

## 12.10.3

### Patch Changes

- 9dae1de: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/zora`.

## 12.10.2

### Patch Changes

- f28aed6: Update dependencies: `@ankhorage/contracts`.

## 12.10.1

### Patch Changes

- ce4001d: Update dependencies: `@ankhorage/color-theory`, `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/runtime`, `@ankhorage/zora`.

## 12.10.0

### Minor Changes

- 33897e6: Allow portable manifest authoring APIs to resolve and edit nodes within an explicit screen.

## 12.9.9

### Patch Changes

- 68481d4: Add explicit Acquisition company-search submission controls.

## 12.9.8

### Patch Changes

- da66714: Add a portable minimal ZORA application starter to the published template catalog.

## 12.9.7

### Patch Changes

- 793fd0d: Update dependencies: `@ankhorage/zora`.

## 12.9.6

### Patch Changes

- a52778d: Expose portable manifest resolution and property mutation APIs through `@ankhorage/templates/authoring`.

## 12.9.5

### Patch Changes

- 4aaad8d: Update dependencies: `@ankhorage/zora`.

## 12.9.4

### Patch Changes

- f43714f: Update dependencies: `@ankhorage/navigator`.

## 12.9.3

### Patch Changes

- bd8cbb1: Update dependencies: `@ankhorage/doctor`, `@ankhorage/runtime`.

## 12.9.2

### Patch Changes

- a1a7d60: Update dependencies: `@ankhorage/contracts`, `@ankhorage/zora`.

## 12.9.1

### Patch Changes

- 4b1627d: Align the Acquisition template with the approved cockpit: production-only Zefix results, real result selection/detail binding, shared responsive search controls, supported filters, and truthful lifecycle states.

## 12.9.0

### Minor Changes

- ac947ab: Add validated public APIs for resolving manifest nodes and updating literal instance properties.

## 12.8.11

### Patch Changes

- e128f3e: Update dependencies: `@ankhorage/zora`.

## 12.8.10

### Patch Changes

- f1c70b4: Update dependencies: `@ankhorage/zora`.

## 12.8.9

### Patch Changes

- 23b2ef0: Update dependencies: `@ankhorage/zora`.

## 12.8.8

### Patch Changes

- c19a4aa: Update dependencies: `@ankhorage/runtime`.

## 12.8.7

### Patch Changes

- 9596fa2: Update dependencies: `@ankhorage/zora`.

## 12.8.6

### Patch Changes

- 3dd99b1: Update dependencies: `@ankhorage/navigator`.

## 12.8.5

### Patch Changes

- 70d5eed: Update dependencies: `@ankhorage/zora`.

## 12.8.4

### Patch Changes

- 4570ef3: Update dependencies: `@ankhorage/zora`.

## 12.8.3

### Patch Changes

- ebefd0b: Update dependencies: `@ankhorage/zora`.

## 12.8.2

### Patch Changes

- b41f2c2: Update dependencies: `@ankhorage/zora`.

## 12.8.1

### Patch Changes

- 8fc0615: Update dependencies: `@ankhorage/runtime`.

## 12.8.0

### Minor Changes

- 8db1fa4: Declare Acquisition with separate Neon development and production databases and Neon Auth environments, without a Supabase Vault requirement or public sign-up, and a compute-free Cloudflare Workers production environment (Worker entry `dist/worker/index.js`, public static assets `dist/web`). Server-side secrets, including `ANKH_AUTH_ALLOWED_SUBJECTS`, are control-plane credential references only. Other templates keep their Supabase configuration.
  Acquisition now ships a declarative sign-in screen with a SignInForm, a `/sign-in` route, an `auth.signIn` submit action and post-sign-in navigation to the configured post-sign-in route.

## 12.7.44

### Patch Changes

- 7732004: Update dependencies: `@ankhorage/zora`.

## 12.7.43

### Patch Changes

- 8f4f386: Update dependencies: `@ankhorage/zora`.

## 12.7.42

### Patch Changes

- 3423468: Update dependencies: `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.7.41

### Patch Changes

- 9fb84b9: Update dependencies: `@ankhorage/navigator`.

## 12.7.40

### Patch Changes

- dca5548: Update dependencies: `@ankhorage/zora`.

## 12.7.39

### Patch Changes

- de7e314: Update dependencies: `@ankhorage/doctor`, `@ankhorage/runtime`.

## 12.7.38

### Patch Changes

- 6a54a9e: Update dependencies: `@ankhorage/contracts`, `@ankhorage/runtime`, `@ankhorage/zora`.

## 12.7.37

### Patch Changes

- 4ac4e0f: Update dependencies: `@ankhorage/navigator`.

## 12.7.36

### Patch Changes

- 4c89dba: Update dependencies: `@ankhorage/doctor`, `@ankhorage/zora`.

## 12.7.35

### Patch Changes

- 95a37b2: Update dependencies: `@ankhorage/contracts`.

## 12.7.34

### Patch Changes

- a31caf6: Update dependencies: `@ankhorage/zora`.

## 12.7.33

### Patch Changes

- d3fcc64: Update dependencies: `@ankhorage/zora`.

## 12.7.32

### Patch Changes

- 41567ea: Update dependencies: `@ankhorage/runtime`.

## 12.7.31

### Patch Changes

- e3bdd9d: Update dependencies: `@ankhorage/zora`.

## 12.7.30

### Patch Changes

- 83c757e: Update dependencies: `@ankhorage/runtime`.

## 12.7.29

### Patch Changes

- b971b96: Update dependencies: `@ankhorage/zora`.

## 12.7.28

### Patch Changes

- 82202d2: Update dependencies: `@ankhorage/runtime`, `@ankhorage/zora`.

## 12.7.27

### Patch Changes

- 51b9280: Update dependencies: `@ankhorage/zora`.

## 12.7.26

### Patch Changes

- 5770b0e: Update dependencies: `@ankhorage/runtime`.
- 916fe9a: Update dependencies: `@ankhorage/zora`.

## 12.7.25

### Patch Changes

- 4fc15e7: Update dependencies: `@ankhorage/zora`.

## 12.7.24

### Patch Changes

- 8e705ae: Update dependencies: `@ankhorage/zora`.

## 12.7.23

### Patch Changes

- 133d3d6: Update dependencies: `@ankhorage/zora`.

## 12.7.22

### Patch Changes

- 41672e5: Update dependencies: `@ankhorage/zora`.

## 12.7.21

### Patch Changes

- 24bbf51: Update dependencies: `@ankhorage/zora`.

## 12.7.20

### Patch Changes

- baeecf6: Update dependencies: `@ankhorage/zora`.

## 12.7.19

### Patch Changes

- 135345e: Update dependencies: `@ankhorage/zora`.

## 12.7.18

### Patch Changes

- 8b10ae0: Update dependencies: `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/runtime`, `@ankhorage/zora`.

## 12.7.17

### Patch Changes

- 3b68276: Update dependencies: `@ankhorage/contracts`, `@ankhorage/navigator`.

## 12.7.16

### Patch Changes

- 89c3e9e: Update dependencies: `@ankhorage/zora`.

## 12.7.15

### Patch Changes

- e7589bb: Update dependencies: `@ankhorage/navigator`.

## 12.7.14

### Patch Changes

- c95a4f0: Update dependencies: `@ankhorage/zora`.

## 12.7.13

### Patch Changes

- 871e244: Update dependencies: `@ankhorage/doctor`, `@ankhorage/runtime`.

## 12.7.12

### Patch Changes

- fa44fb8: Update dependencies: `@ankhorage/contracts`.

## 12.7.11

### Patch Changes

- 17f2509: Update dependencies: `@ankhorage/navigator`.

## 12.7.10

### Patch Changes

- 555bab8: Update dependencies: `@ankhorage/navigator`.

## 12.7.9

### Patch Changes

- b26ef44: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/runtime`, `@ankhorage/zora`.

## 12.7.8

### Patch Changes

- fa99dbc: Configure the Acquisition template with the canonical Supabase Auth flow so trusted broker calls use the application's session.

## 12.7.7

### Patch Changes

- ab1e873: Update dependencies: `@ankhorage/zora`.

## 12.7.6

### Patch Changes

- ea37a91: Update dependencies: `@ankhorage/paradox`, `@ankhorage/zora`.

## 12.7.5

### Patch Changes

- 3277fe6: Consume the published Zefix API descriptor in the Acquisition template.

## 12.7.4

### Patch Changes

- 95fa7cd: Update dependencies: `@ankhorage/zora`.

## 12.7.3

### Patch Changes

- 08b69e7: Update dependencies: `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/runtime`, `@ankhorage/zora`.

## 12.7.2

### Patch Changes

- 4d918c5: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/runtime`.

## 12.7.1

### Patch Changes

- 1a29bfb: Update dependencies: `@ankhorage/utility`.

## 12.7.0

### Minor Changes

- d5d5a46: Add the portable Acquisition template with released DataTable, Timeline, and responsive MasterDetail manifest controls.

## 12.6.88

### Patch Changes

- 8e947d7: Update dependencies: `@ankhorage/zora`.

## 12.6.87

### Patch Changes

- 111a1ee: Keep the packed root entrypoint proof independent from npm publish lifecycle configuration.

## 12.6.86

### Patch Changes

- 4979aa5: Keep the packed Node ESM consumer proof executable during npm publish dry runs.

## 12.6.85

### Patch Changes

- 06934fe: Bundle the root package entrypoint so published template materialization APIs load through native Node ESM.

## 12.6.84

### Patch Changes

- be05b18: Update dependencies: `@ankhorage/zora`.

## 12.6.83

### Patch Changes

- abcecf8: Update dependencies: `@ankhorage/zora`.

## 12.6.82

### Patch Changes

- 7240324: Update dependencies: `@ankhorage/zora`.

## 12.6.81

### Patch Changes

- 1229ec5: Update dependencies: `@ankhorage/zora`.

## 12.6.80

### Patch Changes

- 1457ecd: Update dependencies: `@ankhorage/zora`.

## 12.6.79

### Patch Changes

- cd97dbc: Update dependencies: `@ankhorage/zora`.

## 12.6.78

### Patch Changes

- e58fcaa: Update dependencies: `@ankhorage/runtime`.

## 12.6.77

### Patch Changes

- c07d6b7: Update dependencies: `@ankhorage/zora`.

## 12.6.76

### Patch Changes

- e164caf: Update dependencies: `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/runtime`.

## 12.6.75

### Patch Changes

- d29a52f: Update dependencies: `@ankhorage/runtime`.

## 12.6.74

### Patch Changes

- 124be33: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`.

## 12.6.73

### Patch Changes

- 49ac6a8: Update dependencies: `@ankhorage/contracts`.

## 12.6.72

### Patch Changes

- 229721e: Update dependencies: `@ankhorage/navigator`.

## 12.6.71

### Patch Changes

- eacd61f: Update dependencies: `@ankhorage/contracts`.

## 12.6.70

### Patch Changes

- 3924319: Update dependencies: `@ankhorage/navigator`.

## 12.6.69

### Patch Changes

- 1b2af64: Update dependencies: `@ankhorage/navigator`.

## 12.6.68

### Patch Changes

- 0d24c04: Update dependencies: `@ankhorage/contracts`.

## 12.6.67

### Patch Changes

- aaf2a87: Update dependencies: `@ankhorage/zora`.

## 12.6.66

### Patch Changes

- 34eeeb0: Update dependencies: `@ankhorage/zora`.

## 12.6.65

### Patch Changes

- 647ca8b: Update dependencies: `@ankhorage/zora`.

## 12.6.64

### Patch Changes

- cd6d7ce: Update dependencies: `@ankhorage/zora`.

## 12.6.63

### Patch Changes

- df6b6b8: Update dependencies: `@ankhorage/zora`.

## 12.6.62

### Patch Changes

- ab175af: Update dependencies: `@ankhorage/zora`.

## 12.6.61

### Patch Changes

- 5d4cc0b: Update dependencies: `@ankhorage/zora`.

## 12.6.60

### Patch Changes

- eb1852c: Update dependencies: `@ankhorage/runtime`.

## 12.6.59

### Patch Changes

- f1f0c0e: Update dependencies: `@ankhorage/contracts`.
- ddf5d58: Update dependencies: `@ankhorage/runtime`.

## 12.6.58

### Patch Changes

- 1752e8f: Update dependencies: `@ankhorage/color-theory`.

## 12.6.57

### Patch Changes

- a0330dc: Update dependencies: `@ankhorage/zora`.

## 12.6.56

### Patch Changes

- e63547a: Update dependencies: `@ankhorage/runtime`.

## 12.6.55

### Patch Changes

- 355aed0: Update dependencies: `@ankhorage/runtime`.

## 12.6.54

### Patch Changes

- c874429: Update dependencies: `@ankhorage/contracts`.

## 12.6.53

### Patch Changes

- 786c3ef: Update dependencies: `@ankhorage/zora`.

## 12.6.52

### Patch Changes

- 9f8bbc2: Update dependencies: `@ankhorage/zora`.

## 12.6.51

### Patch Changes

- 93d2779: Update dependencies: `@ankhorage/zora`.

## 12.6.50

### Patch Changes

- de259c1: Update dependencies: `@ankhorage/zora`.

## 12.6.49

### Patch Changes

- b91f72b: Update dependencies: `@ankhorage/zora`.

## 12.6.48

### Patch Changes

- 0fbeddd: Update dependencies: `@ankhorage/zora`.

## 12.6.47

### Patch Changes

- b491ac1: Update dependencies: `@ankhorage/runtime`.

## 12.6.46

### Patch Changes

- d23ce0b: Update dependencies: `@ankhorage/runtime`, `@ankhorage/zora`.

## 12.6.45

### Patch Changes

- 3617213: Update dependencies: `@ankhorage/contracts`.

## 12.6.44

### Patch Changes

- 88e574a: Update dependencies: `@ankhorage/zora`.

## 12.6.43

### Patch Changes

- ba91f29: Update dependencies: `@ankhorage/zora`.

## 12.6.42

### Patch Changes

- 001b304: Update dependencies: `@ankhorage/runtime`.

## 12.6.41

### Patch Changes

- 2ab195a: Update dependencies: `@ankhorage/zora`.

## 12.6.40

### Patch Changes

- 652e31b: Update dependencies: `@ankhorage/zora`.

## 12.6.39

### Patch Changes

- 998b05e: Update dependencies: `@ankhorage/runtime`.

## 12.6.38

### Patch Changes

- c291583: Update dependencies: `@ankhorage/zora`.

## 12.6.37

### Patch Changes

- a035899: Update dependencies: `@ankhorage/zora`.

## 12.6.36

### Patch Changes

- 2738599: Update dependencies: `@ankhorage/runtime`.

## 12.6.35

### Patch Changes

- 4ea8b89: Update dependencies: `@ankhorage/zora`.

## 12.6.34

### Patch Changes

- b5fd007: Update dependencies: `@ankhorage/runtime`.

## 12.6.33

### Patch Changes

- 57fc31e: Update dependencies: `@ankhorage/zora`.

## 12.6.32

### Patch Changes

- a23d4ce: Update dependencies: `@ankhorage/zora`.

## 12.6.31

### Patch Changes

- f1723f2: Update dependencies: `@ankhorage/zora`.

## 12.6.30

### Patch Changes

- d844cb2: Update dependencies: `@ankhorage/runtime`.

## 12.6.29

### Patch Changes

- f2f5ec4: Update dependencies: `@ankhorage/zora`.

## 12.6.28

### Patch Changes

- fe5b48f: Update dependencies: `@ankhorage/runtime`.

## 12.6.27

### Patch Changes

- e3b7f34: Update dependencies: `@ankhorage/zora`.

## 12.6.26

### Patch Changes

- 56d3f5f: Update dependencies: `@ankhorage/zora`.

## 12.6.25

### Patch Changes

- 7539c31: Update dependencies: `@ankhorage/runtime`.

## 12.6.24

### Patch Changes

- 6b549b7: Update dependencies: `@ankhorage/runtime`.

## 12.6.23

### Patch Changes

- d5458eb: Update dependencies: `@ankhorage/zora`.

## 12.6.22

### Patch Changes

- 85c08aa: Update dependencies: `@ankhorage/runtime`.

## 12.6.21

### Patch Changes

- 93958c1: Update dependencies: `@ankhorage/zora`.

## 12.6.20

### Patch Changes

- 44aafce: Update dependencies: `@ankhorage/paradox`, `@ankhorage/zora`.

## 12.6.19

### Patch Changes

- 170939e: Update dependencies: `@ankhorage/zora`.

## 12.6.18

### Patch Changes

- 53aceb1: Update dependencies: `@ankhorage/color-theory`.

## 12.6.17

### Patch Changes

- 48ddf48: Update dependencies: `@ankhorage/runtime`.

## 12.6.16

### Patch Changes

- 5c0ab12: Update dependencies: `@ankhorage/capability`, `@ankhorage/doctor`, `@ankhorage/utility`.

## 12.6.15

### Patch Changes

- b9b2a4d: Update dependencies: `@ankhorage/zora`.

## 12.6.14

### Patch Changes

- 5d82a2a: Update dependencies: `@ankhorage/zora`.

## 12.6.13

### Patch Changes

- d5a5d53: Update dependencies: `@ankhorage/runtime`.

## 12.6.12

### Patch Changes

- 50cd9c0: Update dependencies: `@ankhorage/zora`.

## 12.6.11

### Patch Changes

- d5a5039: Update dependencies: `@ankhorage/runtime`, `@ankhorage/zora`.

## 12.6.10

### Patch Changes

- ce4299f: Update dependencies: `@ankhorage/contracts`.

## 12.6.9

### Patch Changes

- 7eea763: Update dependencies: `@ankhorage/zora`.

## 12.6.8

### Patch Changes

- ee67848: Update dependencies: `@ankhorage/runtime`, `@ankhorage/zora`.

## 12.6.7

### Patch Changes

- 07b08b5: Update dependencies: `@ankhorage/contracts`.

## 12.6.6

### Patch Changes

- cfaeb66: Update dependencies: `@ankhorage/zora`.

## 12.6.5

### Patch Changes

- 8fc8f8c: Update dependencies: `@ankhorage/zora`.

## 12.6.4

### Patch Changes

- 684236f: Update dependencies: `@ankhorage/runtime`.

## 12.6.3

### Patch Changes

- 30fc0ae: Update dependencies: `@ankhorage/zora`.

## 12.6.2

### Patch Changes

- 4824f41: Update dependencies: `@ankhorage/zora`.

## 12.6.1

### Patch Changes

- 9577139: Update dependencies: `@ankhorage/runtime`, `@ankhorage/zora`.

## 12.6.0

### Minor Changes

- 9081496: Expose `materializeTemplateRevision` for materializing a stored manifest revision with catalog-owned template assets.

## 12.5.26

### Patch Changes

- 46f2311: Update dependencies: `@ankhorage/navigator`, `@ankhorage/runtime`.

## 12.5.25

### Patch Changes

- 0adc4b3: Update dependencies: `@ankhorage/contracts`.

## 12.5.24

### Patch Changes

- 9f6c3fe: Update dependencies: `@ankhorage/navigator`, `@ankhorage/runtime`.

## 12.5.23

### Patch Changes

- c43fe7f: Update dependencies: `@ankhorage/runtime`.

## 12.5.22

### Patch Changes

- 160f981: Update dependencies: `@ankhorage/contracts`.

## 12.5.21

### Patch Changes

- aa25bec: Update dependencies: `@ankhorage/zora`.

## 12.5.20

### Patch Changes

- 58ccda3: Update dependencies: `@ankhorage/zora`.

## 12.5.19

### Patch Changes

- 83153c5: Update dependencies: `@ankhorage/navigator`, `@ankhorage/runtime`, `@ankhorage/zora`.

## 12.5.18

### Patch Changes

- e6881db: Update dependencies: `@ankhorage/contracts`.

## 12.5.17

### Patch Changes

- 0862469: Update dependencies: `@ankhorage/paradox`, `@ankhorage/zora`.

## 12.5.16

### Patch Changes

- 0d02fda: Update dependencies: `@ankhorage/zora`.

## 12.5.15

### Patch Changes

- 42668f8: Update dependencies: `@ankhorage/runtime`, `@ankhorage/zora`.

## 12.5.14

### Patch Changes

- b852b7b: Update dependencies: `@ankhorage/navigator`, `@ankhorage/runtime`, `@ankhorage/zora`.

## 12.5.13

### Patch Changes

- 728e1d7: Update dependencies: `@ankhorage/contracts`.

## 12.5.12

### Patch Changes

- 6ef33a3: Update dependencies: `@ankhorage/zora`.

## 12.5.11

### Patch Changes

- 672ee92: Update dependencies: `@ankhorage/navigator`, `@ankhorage/runtime`, `@ankhorage/zora`.

## 12.5.10

### Patch Changes

- d914d23: Update dependencies: `@ankhorage/runtime`.

## 12.5.9

### Patch Changes

- d809073: Update dependencies: `@ankhorage/contracts`.

## 12.5.8

### Patch Changes

- 755c3c2: feat(templates): bind GrossMeister board controls through released state APIs

## 12.5.7

### Patch Changes

- a11020a: Update dependencies: `@ankhorage/zora`.

## 12.5.6

### Patch Changes

- e4cfc65: Update dependencies: `@ankhorage/runtime`.

## 12.5.5

### Patch Changes

- f53294f: Update dependencies: `@ankhorage/runtime`.

## 12.5.4

### Patch Changes

- 805c6ec: Update dependencies: `@ankhorage/zora`.

## 12.5.3

### Patch Changes

- 6ebeb72: Update dependencies: `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.5.2

### Patch Changes

- 05e975f: Update dependencies: `@ankhorage/runtime`.

## 12.5.1

### Patch Changes

- d827531: Update dependencies: `@ankhorage/contracts`.
- 95eed4e: Update dependencies: `@ankhorage/runtime`, `@ankhorage/zora`.

## 12.5.0

### Minor Changes

- bb5e513: Add the GrossMeister Navy configurable chess application template.

## 12.4.18

### Patch Changes

- 5c1e9b4: Update dependencies: `@ankhorage/zora`.

## 12.4.17

### Patch Changes

- 97e4bc6: Update dependencies: `@ankhorage/zora`.

## 12.4.16

### Patch Changes

- 554adc3: Update dependencies: `@ankhorage/zora`.

## 12.4.15

### Patch Changes

- d5d516a: Update dependencies: `@ankhorage/zora`.

## 12.4.14

### Patch Changes

- 9524c3f: Update dependencies: `@ankhorage/zora`.

## 12.4.13

### Patch Changes

- e88150e: Update dependencies: `@ankhorage/zora`.

## 12.4.12

### Patch Changes

- e365bf1: Update dependencies: `@ankhorage/zora`.

## 12.4.11

### Patch Changes

- 82b0d60: Update dependencies: `@ankhorage/runtime`.

## 12.4.10

### Patch Changes

- 7d30231: Update dependencies: `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.4.9

### Patch Changes

- 8e9e7eb: Update dependencies: `@ankhorage/doctor`, `@ankhorage/runtime`.

## 12.4.8

### Patch Changes

- 1d5b5e3: Update dependencies: `@ankhorage/contracts`.

## 12.4.7

### Patch Changes

- 8ad9c1c: Update dependencies: `@ankhorage/zora`.

## 12.4.6

### Patch Changes

- f2fd9b4: Update dependencies: `@ankhorage/zora`.

## 12.4.5

### Patch Changes

- 468ba04: Update dependencies: `@ankhorage/zora`.

## 12.4.4

### Patch Changes

- 8860059: Update dependencies: `@ankhorage/zora`.

## 12.4.3

### Patch Changes

- b6eea35: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/paradox`, `@ankhorage/runtime`, `@ankhorage/zora`.

## 12.4.2

### Patch Changes

- 14e268e: Update dependencies: `@ankhorage/color-theory`, `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`.

## 12.4.1

### Patch Changes

- 50c2937: Report an explicit alert when a SharkPrey training task query succeeds with no matching task.

## 12.4.0

### Minor Changes

- a3708f7: Make NutriFlow's local sample meal log mutate portable in-memory Runtime state before showing its confirmation.

## 12.3.2

### Patch Changes

- e94834b: Update dependencies: `@ankhorage/contracts`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.3.1

### Patch Changes

- 3e78b83: feat: add the Urban Water Monitor template with a provenance-aware static map

## 12.3.0

### Minor Changes

- 438c928: Add the portable NutriFlow food and drink template with local media, navigation, and nutrition companion flows.

## 12.2.6

### Patch Changes

- 1ac3b1f: Update dependencies: `@ankhorage/doctor`, `@ankhorage/navigator`.

## 12.2.5

### Patch Changes

- 5ba798d: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`.

## 12.2.4

### Patch Changes

- d6745a5: Update dependencies: `@ankhorage/zora`.

## 12.2.3

### Patch Changes

- c319201: Reuse Utility's canonical slug display-name formatter when creating standalone template project seeds.

## 12.2.2

### Patch Changes

- f607bb0: Deduplicate template manifests and reuse canonical Utility filesystem helpers.

## 12.2.1

### Patch Changes

- 0edae78: Remove unsupported SharkPrey interaction affordances until application-owned state and lesson capabilities are available.

## 12.2.0

### Minor Changes

- 2cbf284: Add the portable books-reading Reader template with seven manifest-authored screens and the released `ebookReader` capability.

## 12.1.22

### Patch Changes

- a9503cd: Fix SharkPrey Button navigation bindings.

## 12.1.21

### Patch Changes

- 6a58c71: Update dependencies: `@ankhorage/zora`.

## 12.1.20

### Patch Changes

- 2464dbf: Update dependencies: `@ankhorage/navigator`.

## 12.1.19

### Patch Changes

- da4d366: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`.

## 12.1.18

### Patch Changes

- 3f18013: Update dependencies: `@ankhorage/navigator`.

## 12.1.17

### Patch Changes

- 8d05184: Update dependencies: `@ankhorage/navigator`.

## 12.1.16

### Patch Changes

- f35a3e5: Update dependencies: `@ankhorage/zora`.

## 12.1.15

### Patch Changes

- 5896d61: Update dependencies: `@ankhorage/navigator`.

## 12.1.14

### Patch Changes

- d692d06: Update dependencies: `@ankhorage/zora`.

## 12.1.13

### Patch Changes

- 088080c: Update dependencies: `@ankhorage/zora`.

## 12.1.12

### Patch Changes

- c8b3367: Update dependencies: `@ankhorage/zora`.

## 12.1.11

### Patch Changes

- 3de9633: Update dependencies: `@ankhorage/zora`.

## 12.1.10

### Patch Changes

- e3d749d: Update dependencies: `@ankhorage/paradox`, `@ankhorage/zora`.

## 12.1.9

### Patch Changes

- 796d35d: Update dependencies: `@ankhorage/zora`.

## 12.1.8

### Patch Changes

- f9964b2: Update dependencies: `@ankhorage/zora`.

## 12.1.7

### Patch Changes

- 701d9a0: Update dependencies: `@ankhorage/zora`.
- 79e5899: Update dependencies: `@ankhorage/navigator`.

## 12.1.6

### Patch Changes

- 8a09aee: Update dependencies: `@ankhorage/capability`.

## 12.1.5

### Patch Changes

- 00dcf30: Update dependencies: `@ankhorage/zora`.

## 12.1.4

### Patch Changes

- fa4896d: Update dependencies: `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.1.3

### Patch Changes

- c32c0ed: Update dependencies: `@ankhorage/zora`.

## 12.1.2

### Patch Changes

- 6dccc00: Update dependencies: `@ankhorage/doctor`, `@ankhorage/zora`.

## 12.1.1

### Patch Changes

- 8345394: Update dependencies: `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/paradox`, `@ankhorage/zora`.

## 12.1.0

### Minor Changes

- 720fbb4: Migrate authored template manifests to the Contracts 26 capability binding model.

## 12.0.148

### Patch Changes

- db358c4: Update dependencies: `@ankhorage/zora`.

## 12.0.147

### Patch Changes

- 83d37a0: Update dependencies: `@ankhorage/zora`.

## 12.0.146

### Patch Changes

- 45c35dd: Update dependencies: `@ankhorage/zora`.

## 12.0.145

### Patch Changes

- 601fd69: Update dependencies: `@ankhorage/doctor`, `@ankhorage/paradox`, `@ankhorage/zora`.

## 12.0.144

### Patch Changes

- 98d2791: Migrate capability catalog and command identity types to the current Capability APIs.

## 12.0.143

### Patch Changes

- 7a09066: Update dependencies: `@ankhorage/doctor`, `@ankhorage/zora`.

## 12.0.142

### Patch Changes

- 7a1d29f: Update dependencies: `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.0.141

### Patch Changes

- 849def1: Update dependencies: `@ankhorage/contracts`.

## 12.0.140

### Patch Changes

- 6e5e52b: Update dependencies: `@ankhorage/zora`.

## 12.0.139

### Patch Changes

- 8259358: Update dependencies: `@ankhorage/zora`.

## 12.0.138

### Patch Changes

- f063ab2: Update dependencies: `@ankhorage/doctor`, `@ankhorage/zora`.

## 12.0.137

### Patch Changes

- a6ead94: Update dependencies: `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.0.136

### Patch Changes

- 9e3c310: Update dependencies: `@ankhorage/contracts`.

## 12.0.135

### Patch Changes

- f6e73ae: Update dependencies: `@ankhorage/zora`.

## 12.0.134

### Patch Changes

- 167952e: Update dependencies: `@ankhorage/navigator`.

## 12.0.133

### Patch Changes

- 99eac5e: Update dependencies: `@ankhorage/zora`.

## 12.0.132

### Patch Changes

- 8e98298: Update dependencies: `@ankhorage/zora`.

## 12.0.131

### Patch Changes

- 20c7938: Update dependencies: `@ankhorage/zora`.

## 12.0.130

### Patch Changes

- 06bbf6d: Update dependencies: `@ankhorage/zora`.

## 12.0.129

### Patch Changes

- f929a4c: Update dependencies: `@ankhorage/navigator`.

## 12.0.128

### Patch Changes

- Update the Ankhorage capability toolchain and migrate Templates metadata to canonical capability descriptors.

## 12.0.127

### Patch Changes

- 5ec8b1b: Update dependencies: `@ankhorage/zora`.

## 12.0.126

### Patch Changes

- cfb945e: Update dependencies: `@ankhorage/zora`.

## 12.0.125

### Patch Changes

- eda21bd: Update dependencies: `@ankhorage/doctor`, `@ankhorage/zora`.

## 12.0.124

### Patch Changes

- f76d2dd: Update dependencies: `@ankhorage/doctor`, `@ankhorage/zora`.

## 12.0.123

### Patch Changes

- 06622c5: Update dependencies: `@ankhorage/contracts`.

## 12.0.122

### Patch Changes

- bf7bf9b: Update dependencies: `@ankhorage/doctor`, `@ankhorage/zora`.

## 12.0.121

### Patch Changes

- ee71a91: Update dependencies: `@ankhorage/doctor`, `@ankhorage/zora`.

## 12.0.120

### Patch Changes

- 311eb81: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`.

## 12.0.119

### Patch Changes

- 52d1223: Update dependencies: `@ankhorage/zora`.

## 12.0.118

### Patch Changes

- bd6bcc9: Update dependencies: `@ankhorage/zora`.

## 12.0.117

### Patch Changes

- 5322656: Update dependencies: `@ankhorage/zora`.

## 12.0.116

### Patch Changes

- 547cca8: Update dependencies: `@ankhorage/doctor`, `@ankhorage/zora`.

## 12.0.115

### Patch Changes

- b842aee: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/paradox`, `@ankhorage/zora`.

## 12.0.114

### Patch Changes

- 90c9e51: Update dependencies: `@ankhorage/contracts`.

## 12.0.113

### Patch Changes

- c2ec534: Update dependencies: `@ankhorage/doctor`, `@ankhorage/zora`.

## 12.0.112

### Patch Changes

- cc8a808: Update dependencies: `@ankhorage/zora`.

## 12.0.111

### Patch Changes

- 22691d6: Update dependencies: `@ankhorage/zora`.

## 12.0.110

### Patch Changes

- 13c86b1: Update dependencies: `@ankhorage/zora`.

## 12.0.109

### Patch Changes

- 9fa5a47: Update dependencies: `@ankhorage/zora`.

## 12.0.108

### Patch Changes

- 8f1e906: Update dependencies: `@ankhorage/zora`.

## 12.0.107

### Patch Changes

- 5e2aef2: Update dependencies: `@ankhorage/doctor`, `@ankhorage/zora`.

## 12.0.106

### Patch Changes

- 0c1ba2f: Update dependencies: `@ankhorage/doctor`, `@ankhorage/zora`.

## 12.0.105

### Patch Changes

- 333f806: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`.

## 12.0.104

### Patch Changes

- 61e57ee: Update dependencies: `@ankhorage/doctor`, `@ankhorage/zora`.

## 12.0.103

### Patch Changes

- 81803e9: Update Renovate-managed workflows.
- 5d8450d: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/paradox`, `@ankhorage/zora`.

## 12.0.102

### Patch Changes

- 5ede2d0: Update Renovate-managed workflows.
- 03ffa4c: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.0.101

### Patch Changes

- 9f4dc99: Update dependencies: `@ankhorage/zora`.

## 12.0.100

### Patch Changes

- bb5e46d: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`.

## 12.0.99

### Patch Changes

- 3ee3280: Update Renovate-managed workflows.

## 12.0.98

### Patch Changes

- 13f4ad8: Update Renovate-managed workflows.
- 6a6bd5b: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.0.97

### Patch Changes

- 9e8a706: Update Renovate-managed workflows.
- dde9896: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.0.96

### Patch Changes

- 48ccfa2: Update Renovate-managed workflows.
- 02e7624: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.0.95

### Patch Changes

- 7bc5c3e: Update Renovate-managed workflows.
- 0d40f85: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`.

## 12.0.94

### Patch Changes

- f224a24: Update Renovate-managed workflows.
- c10cb43: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.0.93

### Patch Changes

- 9545957: Update Renovate-managed workflows.

## 12.0.92

### Patch Changes

- f878e04: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.0.91

### Patch Changes

- 86e2f71: Update Renovate-managed workflows.
- 6c2f142: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.0.90

### Patch Changes

- 15244e2: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.0.89

### Patch Changes

- bf9eb08: Update Renovate-managed workflows.
- 94244b4: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.0.88

### Patch Changes

- a85e5b0: Update dependencies: `@ankhorage/doctor`, `@ankhorage/zora`.

## 12.0.87

### Patch Changes

- 8070970: Update Renovate-managed workflows.

## 12.0.86

### Patch Changes

- 6a9b3a3: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`.

## 12.0.85

### Patch Changes

- c053ad3: Update Renovate-managed workflows.
- 657280a: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/paradox`, `@ankhorage/zora`.

## 12.0.84

### Patch Changes

- 99ccf64: Update Renovate-managed workflows.
- 30be41c: Update dependencies: `@ankhorage/doctor`, `@ankhorage/paradox`.

## 12.0.83

### Patch Changes

- f7c85de: Update Renovate-managed workflows.
- 71e5e63: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`.

## 12.0.82

### Patch Changes

- acbda42: Remove retired standalone ZORA plugin provenance from current template design and recognition
  artifacts now that Chess, Game, and Tabletop are owned by core ZORA.

## 12.0.81

### Patch Changes

- 36b2e3a: Update Renovate-managed workflows.
- 0d78557: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.0.80

### Patch Changes

- 6ee8ea6: Update Renovate-managed workflows.
- 63e3096: Update dependencies: `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.0.79

### Patch Changes

- a6c79ca: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.0.78

### Patch Changes

- 5678c77: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/paradox`, `@ankhorage/zora`.

## 12.0.77

### Patch Changes

- f0bcc4d: Update Renovate-managed workflows.

## 12.0.76

### Patch Changes

- 9756018: Update Renovate-managed workflows.
- e23777a: Update dependencies: `@ankhorage/navigator`.

## 12.0.75

### Patch Changes

- 52e1dcf: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/zora`.

## 12.0.74

### Patch Changes

- 40b78e4: Update Renovate-managed workflows.
- 05cf6f2: Update dependencies: `@ankhorage/contracts`, `@ankhorage/zora`.

## 12.0.73

### Patch Changes

- 2235d2f: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.0.72

### Patch Changes

- 5f9c407: Update Renovate-managed workflows.

## 12.0.71

### Patch Changes

- 2043b05: Update Renovate-managed workflows.
- 6545fdb: Update dependencies: `@ankhorage/contracts`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.0.70

### Patch Changes

- 774bde2: Update Renovate-managed workflows.
- 8c3cf4b: Update dependencies: `@ankhorage/contracts`, `@ankhorage/zora`.

## 12.0.69

### Patch Changes

- ba32e24: Update Renovate-managed workflows.
- 1dd36b3: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.0.68

### Patch Changes

- d208fae: Update dependencies: `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.0.67

### Patch Changes

- 7bb1234: Update Renovate-managed workflows.
- b5ff200: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/paradox`, `@ankhorage/zora`.

## 12.0.66

### Patch Changes

- 0740aa9: Update dependencies: `@ankhorage/contracts`, `@ankhorage/zora`.

## 12.0.65

### Patch Changes

- c026d39: Update Renovate-managed workflows.

## 12.0.64

### Patch Changes

- fb9c4fb: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/paradox`, `@ankhorage/zora`.

## 12.0.63

### Patch Changes

- cbfa562: Update Renovate-managed workflows.

## 12.0.62

### Patch Changes

- 00d6268: Update Renovate-managed workflows.
- 741e985: Update dependencies: `@ankhorage/contracts`, `@ankhorage/paradox`.

## 12.0.61

### Patch Changes

- 51e64be: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/paradox`, `@ankhorage/zora`.

## 12.0.60

### Patch Changes

- 6eaad31: Update Renovate-managed workflows.

## 12.0.59

### Patch Changes

- b4077cc: Update dependencies: `@ankhorage/contracts`, `@ankhorage/navigator`.

## 12.0.58

### Patch Changes

- 42270a5: Update Renovate-managed workflows.

## 12.0.57

### Patch Changes

- 9234d16: Update Renovate-managed workflows.

## 12.0.56

### Patch Changes

- 2d6a54d: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/paradox`, `@ankhorage/zora`.

## 12.0.55

### Patch Changes

- 05a176b: Update dependencies: `@ankhorage/contracts`.

## 12.0.54

### Patch Changes

- fdef716: Update Renovate-managed workflows.
- 4ab9e03: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/paradox`, `@ankhorage/zora`.

## 12.0.53

### Patch Changes

- 9fe7d09: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.0.52

### Patch Changes

- 795be5c: Update Renovate-managed workflows.

## 12.0.51

### Patch Changes

- a553a42: Update Renovate-managed workflows.
- 0f8fe1a: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/paradox`, `@ankhorage/zora`.

## 12.0.50

### Patch Changes

- 66d65dc: Update dependencies: `@types/node`.
- bf888d9: Update Renovate-managed workflows.
- b722e83: Update dependencies: `@ankhorage/doctor`, `@ankhorage/zora`.

## 12.0.49

### Patch Changes

- 850f34a: Update dependencies: `@ankhorage/contracts`, `@ankhorage/navigator`, `@ankhorage/paradox`, `@ankhorage/zora`.

## 12.0.48

### Patch Changes

- 6c073ea: Update Renovate-managed workflows.

## 12.0.47

### Patch Changes

- db4e62c: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.0.46

### Patch Changes

- f81c90a: Update dependencies: `@ankhorage/contracts`, `@ankhorage/navigator`, `@ankhorage/paradox`, `@ankhorage/zora`.

## 12.0.45

### Patch Changes

- b83158b: Update Renovate-managed workflows.

## 12.0.44

### Patch Changes

- 3d46b65: Update dependencies: `@ankhorage/contracts`, `@ankhorage/zora`.

## 12.0.43

### Patch Changes

- adae9d9: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/paradox`.

## 12.0.42

### Patch Changes

- 3921801: Update dependencies: `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/paradox`, `@ankhorage/zora`.

## 12.0.41

### Patch Changes

- 519fb88: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.0.40

### Patch Changes

- 88dfdc1: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/paradox`, `@ankhorage/zora`.
- 958d36f: Update Renovate-managed workflows.

## 12.0.39

### Patch Changes

- f20a969: Update Renovate-managed workflows.

## 12.0.38

### Patch Changes

- 1019668: Update Renovate-managed workflows.

## 12.0.37

### Patch Changes

- c667a58: Update Renovate-managed workflows.

## 12.0.36

### Patch Changes

- 3fb93ef: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/paradox`, `@ankhorage/zora`.

## 12.0.35

### Patch Changes

- 388c8a2: Update Renovate-managed workflows.
- e0057be: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/zora`.

## 12.0.34

### Patch Changes

- f62e32d: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.0.33

### Patch Changes

- 73046cc: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/zora`.

## 12.0.32

### Patch Changes

- e9e8364: Update Renovate-managed workflows.

## 12.0.31

### Patch Changes

- 80509b2: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`.

## 12.0.30

### Patch Changes

- 3e2b3cc: Update Renovate-managed workflows.
- 4552cf5: Update dependencies: `@ankhorage/contracts`.

## 12.0.29

### Patch Changes

- d1f477b: Update Renovate-managed workflows.
- c81a04e: Update dependencies: `@ankhorage/doctor`.

## 12.0.28

### Patch Changes

- 83cabf6: Update Renovate-managed workflows.
- 85778ad: Update dependencies: `@ankhorage/contracts`, `@ankhorage/navigator`.

## 12.0.27

### Patch Changes

- 4cfed36: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`.

## 12.0.26

### Patch Changes

- a19369e: Update dependencies: `@ankhorage/contracts`.

## 12.0.25

### Patch Changes

- e0e635e: Update Renovate-managed workflows.

## 12.0.24

### Patch Changes

- 83522fa: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`.

## 12.0.23

### Patch Changes

- 5945cc7: Update Renovate-managed workflows.
- 5cbdc70: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`.

## 12.0.22

### Patch Changes

- 0d79f22: Update Renovate-managed workflows.
- 0a45d2b: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`.

## 12.0.21

### Patch Changes

- fb4025c: Update Renovate-managed workflows.
- 8de75da: Update dependencies: `@ankhorage/contracts`, `@ankhorage/navigator`.

## 12.0.20

### Patch Changes

- 5417481: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`.

## 12.0.19

### Patch Changes

- 505e98c: Update Renovate-managed workflows.
- fa07b78: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`.

## 12.0.18

### Patch Changes

- 86921a4: Update Renovate-managed workflows.
- 48f0a30: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`.

## 12.0.17

### Patch Changes

- 5f60252: Update Renovate-managed workflows.
- 3b4b923: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`.

## 12.0.16

### Patch Changes

- 452fcb2: Update Renovate-managed workflows.

## 12.0.15

### Patch Changes

- 46a6490: Update Renovate-managed workflows.

## 12.0.14

### Patch Changes

- 3726003: Update dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/zora`.

## 12.0.13

### Patch Changes

- 78d94fb: Update Renovate-managed workflows.
- 620d2a9: Update dependencies: `typescript`.

## 12.0.12

### Patch Changes

- 472539d: Update dependencies: `@ankhorage/zora`.

## 12.0.11

### Patch Changes

- ccf54db: Update Ankhorage dependencies: `@ankhorage/navigator`.

## 12.0.10

### Patch Changes

- 4cf9bc1: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 12.0.9

### Patch Changes

- d2270b4: Update Ankhorage dependencies: `@ankhorage/zora`.

## 12.0.8

### Patch Changes

- eae43bc: Update Ankhorage dependencies: `@ankhorage/doctor`, `@ankhorage/zora`.

## 12.0.7

### Patch Changes

- b7aad3d: Update Ankhorage dependencies: `@ankhorage/doctor`, `@ankhorage/paradox`, `@ankhorage/zora`.

## 12.0.6

### Patch Changes

- caed040: Update dependencies from Renovate pull request #320.

## 12.0.5

### Patch Changes

- ef7d853: Update dependencies from Renovate pull request #337.

## 12.0.4

### Patch Changes

- 9b787e8: Update Ankhorage dependencies: `@ankhorage/doctor`, `@ankhorage/zora`.

## 12.0.3

### Patch Changes

- 0e6c222: refactor: consume canonical core ZORA metadata and remove the obsolete tabletop plugin dependency

## 12.0.2

### Patch Changes

- 7b70e0c: Update Ankhorage dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/navigator`, `@ankhorage/paradox`, `@ankhorage/zora-tabletop`, `@ankhorage/zora`.

## 12.0.1

### Patch Changes

- a3f5e79: Update Ankhorage dependencies: `@ankhorage/zora`.

## 12.0.0

### Major Changes

- 6b53ad7: Migrate template manifests and authoring inputs to Contracts 22 canonical registries and serializable sets.

## 11.0.6

### Patch Changes

- 5e7259f: Bind the SharkPrey training setup to all production poker categories, table sizes, streets, and difficulty levels.

## 11.0.5

### Patch Changes

- 91ba740: Update Templates to the released ZORA 19 boundary and require ZORA Tabletop 0.1.2 so composed authoring metadata uses only current ZORA extension hosts.

## 11.0.4

### Patch Changes

- c43bcae: Consume the current released infrastructure contracts while keeping template manifests on the canonical `environments.local` shape.

## 11.0.3

### Patch Changes

- 852d678: Align the SharkPrey training template with the live poker API and expose only the currently published MTT 9-max preflop curriculum.

## 11.0.2

### Patch Changes

- aac1741: Consume Navigator's deliberate responsive rail and sidebar geometry, give every published template
  an explicit ZORA screen-width contract, and expand SharkPrey tabletop and content screens at desktop
  sizes.

## 11.0.1

### Patch Changes

- c4c5c1d: Remove the SharkScope account connection setting from the SharkPrey education template.

## 11.0.0

### Major Changes

- e2c2084: Generate environment-aware infrastructure manifests against `@ankhorage/contracts` 15, use explicit compute/runtime and object-storage providers, and declare Legend state only through the application-level state contract.

## 10.0.3

### Patch Changes

- fda4e6f: Use a dedicated Android-safe SharkPrey splash asset and keep theme overrides within the supported splash-screen contract.

## 10.0.2

### Patch Changes

- eaaef2c: Remove the unused SharkPrey React splash screen and navigator route while retaining the native splash configuration and design evidence.

## 10.0.1

### Patch Changes

- a116528: Use package metadata as the default Paradox documentation title and description.

## 10.0.0

### Major Changes

- 8e2af29: Adopt the Contracts v13 splash-screen media-reference contract, reference SharkPrey's native splash through its bundled logo asset, and stop emitting nonexistent default splash image paths.

## 9.7.5

### Patch Changes

- ed68a21: Preconfigure SharkPrey's complete poker training API and replace hardcoded task, answer, and review data with canonical runtime bindings.

## 9.7.4

### Patch Changes

- 22436fc: Align template manifests and validation with ZORA 9 and the current Navigator release, using TextInput for text entry.

## 9.7.3

### Patch Changes

- e1cf3a1: Bind SharkPrey to live poker training tasks through PokerTrainingTable.

## 9.7.2

### Patch Changes

- 4e1ca4a: Reconstruct the four Stillpath screens with responsive Navigator tabs, regenerated runtime media, and documented owner API limitations.

## 9.7.1

### Patch Changes

- bc38ab7: Require ZORA 4.5 so SharkPrey's icon radio groups use their released authoring and runtime API.

## 9.7.0

### Minor Changes

- 1e84d2c: Add the SharkPrey education template with ten ZORA screens, reusable SVG media, Navigator routes and the Tabletop poker table.

  Include the contents of template asset directories in published packages so bundled media can be materialized after installation.

### Patch Changes

- 1e84d2c: Make the Close chat template navigation responsive and move direct-chat back navigation into the native app bar.

## 9.6.0

### Minor Changes

- d0566a5: Add the SharkPrey education template with ten ZORA screens, reusable SVG media, Navigator routes and the Tabletop poker table.

  Include the contents of template asset directories in published packages so bundled media can be materialized after installation.

## 9.5.0

### Minor Changes

- 319dc7a: Add the Close mobile social/chat manifest with generated screen concepts, reusable lake media, and Navigator-owned stack and tabs. Document unsupported social operations and messaging interactions for subsequent implementation.

## 9.4.1

### Patch Changes

- 9abccd2: Update the released Devtools, Utility, and ZORA image-analysis dependency chain.

## 9.4.0

### Minor Changes

- 393eebc: Render the SharkPrey decision screen with the canonical ZORA TabletopTable plugin node.

## 9.3.6

### Patch Changes

- fe566f6: Migrate SharkPrey to current Headless Tabs with Train as the initial tab at `/train`,
  one direct training setup screen, and follow-up screens in the outer stack.

## 9.3.5

### Patch Changes

- 94e3573: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 9.3.4

### Patch Changes

- c785197: Update Ankhorage dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`, `@ankhorage/zora`.

## 9.3.3

### Patch Changes

- 67c8b8e: Use cross-platform custom tabs for SharkPrey so its bundled SVG navigation icons resolve on Android, iOS, and web.

## 9.3.2

### Patch Changes

- 145e070: Align portable template manifest authoring with the Contracts 11 navigator slice.
- 71269c1: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 9.3.1

### Patch Changes

- cf5eeda: Adopt the released ZORA Designer workflow for separate SVG and image assets, checked template asset copying, and media-backed Icon/Image manifest composition.

## 9.3.0

### Minor Changes

- 6c6d967: Bundle the SharkPrey navigation icons as SVG assets and reference them through manifest media.

### Patch Changes

- 5205185: Adopt the released `AppNavigatorManifest` contract from `@ankhorage/contracts@10` while preserving template and category manifest behavior.

## 9.2.1

### Patch Changes

- 7250c17: Align SharkPrey's authenticated landing route with onboarding and block release manifests whose navigator initial routes or auth landing routes do not resolve.

## 9.2.0

### Minor Changes

- 5c167e5: Add the SharkPrey adaptive NLHE education template with ten mobile design-evidence screens and a bundled brand asset.

## 9.1.5

### Patch Changes

- 2d8dee0: Run the synchronized ZORA Designer catalog through its TypeScript entrypoint.

## 9.1.4

### Patch Changes

- 6da9e3b: Add the Stillpath lifestyle template reconstructed from ZORA Designer screen evidence, with bundled runtime imagery kept separate from the reference screens.

## 9.1.3

### Patch Changes

- acd44d4: Replace the generated starter/default catalog with portable standalone templates, filesystem-generated discovery, template-local image assets, and the simplified ZORA designer authoring workflow.

## 9.1.2

### Patch Changes

- 1b19bfc: fix: restructure ebanking-mobile template and update scaffold script

## 9.1.1

### Patch Changes

- 5a0f26b: Update Ankhorage dependencies: `@ankhorage/contracts`, `@ankhorage/doctor`.

## 9.1.0

### Minor Changes

- c4654b8: Add a mobile e-banking starter with Home, Assets, Payments, Invest, and More tabs.

## 9.0.2

### Patch Changes

- 9d7b81e: Remove the Plant Journal starter template and its bundled design and runtime imagery.

## 9.0.1

### Patch Changes

- 582d560: Add the Plant Journal Lifestyle starter template with bundled botanical imagery.

## 9.0.0

### Major Changes

- 0dcc320: Return starter-template artifacts with verified bundled image descriptors and materialize their bytes into generated projects.

## 8.0.0

### Major Changes

- 407303f: Make Templates the canonical owner of reconciled category design presets, the exhaustive mode-aware tone-pair catalog, ZORA-compiled category theme resolution, and deterministic manifest authoring diagnostics. Replace the former singular `primaryColor` and `harmony` preset fields with ordered reviewed recommendations, add durable intent/font/density/shape direction, and remove the invalid unknown-category fallback.

  CHANGE REQUIRED: update `@ankhorage/zora` from `^3.3.3` to `^4.0.0` and add the direct `@ankhorage/color-theory` dependency used to construct branded compiler contrast inputs. Templates now consumes the ZORA 4 theme compiler and canonical MissingElement metadata.

  VERIFIED: NO CHANGE REQUIRED for ZORA 3.3.4; that release only refreshed Surface and introduced no Templates API migration beyond the ZORA 4 compiler adoption above.

## 7.0.3

### Patch Changes

- 7dc81fc: Update Ankhorage dependencies: `@ankhorage/zora`.

## 7.0.2

### Patch Changes

- e950c12: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 7.0.1

### Patch Changes

- 41f4528: Update Ankhorage dependencies: `@ankhorage/contracts`, `@ankhorage/paradox`, `@ankhorage/zora`.

## 7.0.0

### Major Changes

- 51b41dd: Migrate template manifests to Contracts 8 canonical APIs and make the Nutrition catalog scanner use the shared external Nutrition HTTP API through `infra.apis[]` instead of generated API database projection or API data sources.

## 6.1.0

### Minor Changes

- 87febd5: Add the authorable ZORA ThemeModeToggle as a starter Settings/Profile default while leaving templates without a settings surface unchanged.

## 6.0.0

### Major Changes

- 6977947: Generate Contracts 6 manifests with the canonical `infra.modules` module registry and remove the legacy module field names from template output.

## 5.0.0

### Major Changes

- c8c24fa: Generate route manifests with the canonical `showInPrimaryNavigation` contract from Contracts 5, preserving hidden routes as navigable entries for Tabs and Drawer navigation.

## 4.0.0

### Major Changes

- d0b77f8: Migrate the nutrition catalog scanner starter to the final Contracts 4 generated API model, canonical generated/external data-source projections, and stable CRUD operation references.

## 3.0.1

### Patch Changes

- 3fa0176: update ZORA

## 3.0.0

### Major Changes

- 8627bee: Emit the canonical AppManifest metadata category from generated starter manifests and update the contracts dependency to the manifest category contract.

## 2.2.0

### Minor Changes

- 8fcac9a: Add canonical Google, Apple, and combined OAuth manifest fixtures, and remove template-owned OAuth provider screen generation so Studio remains the single auth UI/runtime owner.

## 2.1.0

### Minor Changes

- cbf1c5a: Emit the canonical `infra.secretStore.provider = "supabase-vault"` selection from one shared Supabase infra preset across every generated first-party category manifest.

## 2.0.0

### Major Changes

- 7a1d9ad: Generate authentication flow only under `infra.auth.flow`, resolve default OAuth routes through the contracts helper, remove implicit authorization from first-party templates, and reject reintroduction of `settings.authFlow`.

## 1.9.2

### Patch Changes

- 6dd2cec: Move the standalone executable into the canonical `src/cli/` folder while keeping the provider export at `src/cli/index.ts`.

## 1.9.1

### Patch Changes

- 82d0247: Release package entry changes.

## 1.9.0

### Minor Changes

- 18fd9d2: Add Ankh provider metadata, standalone CLI commands, and manifest-first template seed creation.

## 1.8.9

### Patch Changes

- 8114302: Update the nutrition catalog scan starter to use a generic product detail screen loader, preserve wrapped product list repeats, and render a runtime-driven empty state for successful empty product lists.

## 1.8.8

### Patch Changes

- 0336efe: Remove the nutrition scanner starter's hidden root fallback route and make the visible products tab the top-level initial route. Root `/` startup remains generator-owned while the authenticated landing path stays `/products`.

## 1.8.7

### Patch Changes

- 0b90b7d: Fix the nutrition scanner starter's Expo Router tab anchor and web startup routing.

  Generated nutrition scanner apps now anchor the tabs layout to the visible `products` tab, keep `/` as a hidden fallback route, preserve `/products` as the signed-in landing path, and avoid invalid `index` tab anchors during Expo Router startup.

## 1.8.6

### Patch Changes

- Release trigger
- c0966db: Release Trigger

## 1.8.5

### Patch Changes

- 7c0430b: Fix nutrition web route nesting

## 1.8.4

### Patch Changes

- bc1b2c4: Align the nutrition scanner starter with the cleaned product-centric nutrition API.

  Generated nutrition scanner apps now target the single-table `nutrition_products` MVP contract, use direct product CRUD and barcode lookup endpoints, handle duplicate barcode conflicts, and remove stale capture/challenge/review/store-observation assumptions.

## 1.8.3

### Patch Changes

- 481d13b: Align the food/drink nutrition catalog scanner starter with the current product-centric nutrition API.

  Generated nutrition scanner manifests now use direct product CRUD operations under `/v1/nutrition/products`, full runtime product operation paths, and `packageLabel`-based product data instead of the legacy capture/challenge/event flow.
  EOF

## 1.8.2

### Patch Changes

- 14e32f8: Fix wrong nutrition api baseUrl

## 1.8.1

### Patch Changes

- e3e2208: Rewrite the nutrition catalog scan starter to render catalog products through generic repeated product-card bindings backed by `products.list`.

## 1.8.0

### Minor Changes

- 16a2a1f: Emit runtime `dataSources` and `dataBindings` for the nutrition catalog scan starter so scanner lookups and product-card navigation no longer depend on opaque action strings.

## 1.7.4

### Patch Changes

- 4fd369f: Update nutrition app template (scanner) and set the camera permission as a requirement

## 1.7.3

### Patch Changes

- 7f994ac: Use tabs navigation and collapsed disclosure sections for the Urban Water Monitor starter.

## 1.7.2

### Patch Changes

- 4a2adc0: Fix Urban Water Monitor starter root route so generated authenticated apps resolve /.

## 1.7.1

### Patch Changes

- 5ebfab7: Add the `urban-water-monitor` starter variant under Business & Productivity.

  The new template introduces a single Project screen for an event-based urban water monitoring concept, covering field campaigns, sampling workflows, lab result handling, API strategy, data trust, stakeholder communication, MVP scope, and future screens.

  Also reorganize existing named starter variants into per-template folders under their category directories while preserving public template IDs, labels, descriptions, and generated manifest behavior.

## 1.7.0

### Minor Changes

- 368456f: Make the nutrition scanner starter useful with Products, Scan, Stats, and Profile tabs plus direct ZORA scanner and product grid nodes.

## 1.6.0

### Minor Changes

- 870ebf3: Add generated domain data API declarations to the nutrition catalog scan starter.

## 1.5.0

### Minor Changes

- d70345c: Update the nutrition catalog scan starter to model a restricted scanner challenge with global auth, Supabase profile metadata, challenge routes, and leaderboard/profile screens.

## 1.4.0

### Minor Changes

- aea3450: Add a `food_drink/nutrition-catalog-scan` starter manifest for Swiss nutrition product catalog apps with ZORA-first product browsing, scan-to-add capture flow, and API Gateway integration guidance.

## 1.3.4

### Patch Changes

- 7f7c6a8: Keep the poker/card trainer starter API-neutral by removing generated `poker_situations` manifest data and switching sample table copy from `Hero` to `User` terminology.

## 1.3.3

### Patch Changes

- 58b67ed: Improve the generated poker/card trainer starter with a compact trainer layout, visible hero cards, horizontal decisions, hidden initial feedback, and API-first `poker_situations` seed data.

## 1.3.2

### Patch Changes

- d2e2571: Render poker trainer decision actions as a readable ButtonGroup.

## 1.3.1

### Patch Changes

- 3b7eb55: Use the canonical splash screen manifest contract from `@ankhorage/contracts`.

## 1.3.0

### Minor Changes

- bc2db84: Generate OAuth-aware provider entry screens from manifest auth config.

## 1.2.23

### Patch Changes

- 3e61f48: Add default splash screen branding to generated starter manifests.

## 1.2.22

### Patch Changes

- d0ece74: Update packages

## 1.2.21

### Patch Changes

- 77595d3: Add an opening-book panel below the chess starter board.

## 1.2.20

### Patch Changes

- 47c0492: Add a games card-trainer starter template using tabletop presentation components.

## 1.2.19

### Patch Changes

- 52a437c: Update ZORA

## 1.2.18

### Patch Changes

- 6495bfe: Keep the games chess starter home screen focused on the ChessBoard.

## 1.2.17

### Patch Changes

- 1db98fd: Render a real ChessBoard node in the games chess starter home screen.

## 1.2.16

### Patch Changes

- 21ca5f0: Correct the games chess starter to generate Home and Settings tabs.

## 1.2.15

### Patch Changes

- b22f678: Expose starter template listing APIs and add a games chess starter template.

## 1.2.14

### Patch Changes

- 1cb8715: Generate ZORA `Screen` and `ScreenSection` manifest nodes instead of the removed `Page`, `PageHeader`, and `PageSection` nodes.
- 5ef4b15: Update ZORA

## 1.2.13

### Patch Changes

- e39e97d: Update ZORA

## 1.2.12

### Patch Changes

- 31f01d1: Update packages

## 1.2.11

### Patch Changes

- ebdf9e4: Update ZORA

## 1.2.10

### Patch Changes

- f1a62e0: Update ZORA

## 1.2.9

### Patch Changes

- 7bd33ef: Update ZORA

## 1.2.8

### Patch Changes

- 2752f21: Update ZORA

## 1.2.7

### Patch Changes

- dfec107: Update ZORA

## 1.2.6

### Patch Changes

- 7d5707b: Update ZORA

## 1.2.5

### Patch Changes

- 2e15a9c: Update ZORA

## 1.2.4

### Patch Changes

- 96ebcb1: Add default storage infra to generated app manifests.

## 1.2.3

### Patch Changes

- ad37cc4: Update ZORA & CONTRACTS

## 1.2.2

### Patch Changes

- 274e971: Update ZORA

## 1.2.1

### Patch Changes

- 4def903: Update ZORA

## 1.2.0

### Minor Changes

- cf2aea1: Expand starter template coverage to every `AppCategory`.

  Every app category now resolves to a dedicated starter template with an explicit navigator type, category-aware route labels, route-specific `material-community` icons, category theme defaults, and meaningful ZORA-based starter screens. Unknown runtime category strings still fall back to the generic starter behavior.

## 1.1.9

### Patch Changes

- f64788a: update packages

## 1.1.8

### Patch Changes

- 76d1252: Update ZORA

## 1.1.7

### Patch Changes

- update ZORA

## 1.1.6

### Patch Changes

- 5eb272a: Update ZORA

## 1.1.5

### Patch Changes

- ef3a58a: Update ZORA & CONTRACTS

## 1.1.4

### Patch Changes

- c3b1933: Update Ankhorage package dependencies to the latest published Contracts/ZORA releases and remove serialized `colorTone` from generated template manifests, presets, seeds, and tests.

## 1.1.3

### Patch Changes

- 1317c63: update @ankhorage/zora & @ankhorage/contracts
- af4be40: Update ZORA

## 1.1.2

### Patch Changes

- 061fb82: update @ankhorage/zora & @ankhorage/contracts
- 81c8841: Rename systemTone to colorTone
- 9e397ea: Update @ankhorage/zora & @ankhorage/contracts"

## 1.1.1

### Patch Changes

- 1c87c93: Remove the fallback starter's route-level `sign-in` screen so global auth remains represented through infra and auth flow settings instead of navigation.

## 1.1.0

### Minor Changes

- 3adf66e: Add category-specific starter template variants for existing AppCategory values while keeping unsupported categories on the generic fallback path.

## 1.0.0

### Major Changes

- edab0ba: Adopt canonical sign-in, sign-up, and sign-out auth flow fields and generated starter routes, and tighten serialized ZORA node prop typing.

### Patch Changes

- 2feb951: Update @bun/types
- 7c62157: Add 'version-packages' script for releasing"

## 0.1.1

### Patch Changes

- Refresh the README copy so the published package overview and starter-template positioning stay aligned with the current messaging.

## 0.1.0

### Initial release

- bootstrap the standalone `@ankhorage/templates` package
- add ZORA-based starter template generation
- separate category presets from template structure
- expose manifest generation through a root-only public API
- consume shared `AppCategory` and `APP_CATEGORIES` from `@ankhorage/contracts`
