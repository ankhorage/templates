---
schema: zora-designer/v1
documentKind: configuration
status: blocked
language: en
source:
  mode: template
  inputs:
    - "Locked desktop original: 05 Acquisition.png, SHA-256 e1b4dbea17915d3110bc2ec33380413a3edd2a8d786cf5ff7768078e244e39aa"
    - "Annotated desktop mapping: SHA-256 1911e1449f4ac4da6e4e32a6729a1eb526407990ba31b57fa077e051a54adc9a"
    - "Native mobile structure proposal: SHA-256 4249246afd95a3cdb6160807763e0eb84d3abaab03b56291446b5fb61268cff7"
  evidence:
    - id: acquisition-desktop-original
      kind: supplied locked design
      url: https://chatgpt.com/space/page_9a2ea3bae6d881918501e383b6b215ee
    - id: acquisition-desktop-annotated
      kind: supplied component mapping
      url: https://chatgpt.com/space/page_e6daf9ba2d448191b6c6abf0adeecb3e
    - id: acquisition-mobile-proposal
      kind: supplied structure proposal
      url: https://chatgpt.com/space/page_e6daf9ba2d448191b6c6abf0adeecb3e
config:
  category:
    value: business_productivity
    origin: user
  intent:
    value: "Company acquisition discovery, detail review, and next-step preparation without a live provider."
    origin: user
  platforms:
    value: [ios, android, web]
    origin: user
  viewport:
    value:
      compact: [390, 844]
      expanded: [1586, 992]
    origin: observed
  themes:
    value: [light, dark]
    origin: user
  primary:
    value: "#7C3AED"
    origin: derived
  harmony:
    value: analogous
    origin: derived
  navigator:
    value: "One master-detail Stack per flow inside the responsive headless tabs: compact pushes the UID detail route, medium and expanded split list and detail."
    origin: derived
derivation:
  provenance:
    contracts: 31.17.0
    navigator: 3.19.0
    runtime: 6.15.6
    expo-runtime: 11.12.0
    zora: 36.15.0
    data-sources: 2.18.4
    projects: 2.23.1
  diagnostics:
    - "Published ZORA exposes Timeline, the virtualized FlatList with endReached, the responsive Popover with a trigger icon, AppBar search and back slots, and clearable Select and SearchInput."
    - "Published Navigator validates the master-detail relationship of a Stack; Companies and Acquisition list each declare exactly one master and one dynamic detail view."
    - "Acquisition declares Zefix PublicREST search/UID operations in infra.apis with Basic credential reference zefix-credentials; no credential values."
    - "Acquisition declares one PostgreSQL data source (acquisition-db, adapter @ankhorage/db-postgres createNeonPostgresAdapter without adapter configuration) with the collections acquisition_companies (primary key uid), acquisition_contacts and acquisition_activities, and the internal REST API acquisition whose operations are generic database operations (company.list/get/create/update/delete, contact.list/create, activity.list/create). The collections are provisioned separately through the generic administration contract; this template performs no provisioning."
    - "Call and Email: each contact row binds a ZORA Link whose href is the published BindingExpression string composition tel: or mailto: followed by the stored phone or email (Contracts 29.11.0, Runtime 6.4.2). A missing, null, empty or blank value resolves to an empty href and a disabled Link, so no active link exists. On web ZORA Link renders a browser anchor; on native it calls Linking.openURL with the same href because Runtime assigns no press handler."
    - "Company image in the persisted list: the persisted list is a virtualized FlatList repeat of Pressable rows over the confirmed company list result. Each row contains the Image with the neutral company-placeholder media reference, the stored name and UID, status, follow-up date and website Link; pressing the row opens the detail route, which loads the record through the existing get, contact list and activity list operations by the route UID. Confirmed writes publish the reloaded rows to session state for the mounted list. ListItem is not a direct manifest node and is not used."
    - "Timeline identity: ZORA includes the published correction (33.1.0) for repeated item ids, so several activities on the same day render with stable, distinct entries. The template keeps the existing occurred_on projection; no artificial identifier is introduced."
    - "Selected company highlight: the master row View binds borderColor to a lookup over a filter of the repeated company against navigator.route params.uid (primary for the routed company, otherwise border), so split view, deep links and history agree without a separate active-row state."
    - "The Acquisition list flow is separate from the Companies search flow. Search results are never persisted until the user adds one to the list; the Zefix UID is the natural primary key of a list record."
    - "Every save status (saving, saved, failed) derives from the confirmed result slot of the executed operation: a status is written as saved only when the result exists and as failed when it does not. Dependent reloads run only after confirmation."
    - "Contacts and activities are append-only: the published database executor requires an identifier for update and delete, and neither Runtime nor the database declaration can generate one. Activity dates are entered by the user; the history is ordered newest first by that date."
    - "AppBar: the Companies master assigns branding (Acquisition), the SearchInput search slot (collapsed to an icon on compact by ZORA) and the filter Popover plus sign-out actions. Detail screens bind showBack to navigator.route canGoBack and call navigator.back with their master route as fallback."
    - "Federated search: one committed query is classified by manifest rules into UID (Zefix get-by-uid and LINDAS search-by-uid) or name (Zefix search and LINDAS search-by-text) providers, merged and deduplicated by normalized UID with Zefix first. Only submit, clear, filter changes, browse and endReached reach a provider."
    - "LINDAS search-by-text and search-by-uid are the fixed-shape operations the Projects trusted host implements. @ankhorage/data-sources publishes only company.discover, so the template declares the two operations on the published descriptor."
    - "Filters: canton maps to the Zefix code or the LINDAS FSO number; status maps to Zefix activeOnly (LINDAS holds only registered companies); legal form is a declared federated filter, so LINDAS is reported as skipped. A UID lookup hides a Zefix record outside the selected canton or status. Browse by location queries LINDAS company.discover for the selected canton and optional municipality; changing a filter while browsing clears those rows until Browse is pressed again."
    - "The legal-form Select filters the api.zefix.legal-form.list result to published identities and English labels with the released language fallbacks, and uses the canonical Select clear action."
    - "Only Zefix pages of one response exist for name searches; LINDAS continues by offset when the list end is reached. The persisted list loads through the existing unpaged company.list operation and is virtualized."
    - "The persisted detail has a company header (image, name, UID, legal seat, website Link, status Badge, Remove action) and a Grid with Company Basics and Contacts beside History and Next Step inside one bounded ScrollView."
    - "Company Basics is a published DescriptionList on both detail screens. The Companies detail loads Zefix by route UID and LINDAS as partial data, naming the source. Call result is a published SegmentedControl over the same four stored values and draft state, inside a horizontal ScrollView because the group does not wrap."
    - "Contact rows bind the Call and Email Link label to the stored phone or email (No phone, No email when missing); the tel: and mailto: href and disabled bindings are unchanged."
    - "Section, row and Link icons are named Ionicons; the bundled artwork is three repository SVGs."
    - "Sidebar artwork: acquisition-sidebar-wave.svg was drawn by hand as vector paths and gradients from the sidebar area of the desktop reference. It is a re-creation, not the original artwork file, and is assigned to appearance.sidebarBackground, which only the expanded sidebar renders. It was compared as a standalone rendering only, not inside the running app."
    - "Session guard: the workspace route declares the authenticated guard and sign-in is the only public route; there is no sign-up route. Re-evaluating the guard after a session change needs Navigator 3.17.7 and holding content until the first session check needs Expo Runtime 11.9.2. Sign-out is a button in the AppBar actions slot of both workspace screens and returns to sign-in once auth.signOut succeeds. The guard protects navigation only; data access is authorized by the host."
    - "Production domain acquisition.ankhorage.com is declared on the Workers runtime; DNS and deployment are not performed by this template."
    - "This delivery performed no browser, device or live-provider run and claims no visual acceptance. The reference links for the annotated mapping and native mobile proposal are not accessible."
  assumptions:
    - "Production contains no fictional company, contact, or history records."
  ownerRuntimeDrift:
    - owner: "@ankhorage/expo-runtime"
      path: "generated app shell renders ZoraProvider without the bottomSheet capability"
      decision: "Required correction. The responsive filter Popover mounts a sheet on compact and useBottomSheet throws without BottomSheetProvider. No template workaround is applied."
    - owner: "@ankhorage/data-sources"
      path: "createLindasZefixOpenDataApi omits company.search-by-text and company.search-by-uid"
      decision: "Not blocking: the template declares both operations as the Projects host expects them."
tokens:
  light:
    source: "manifest acquisition theme; owner compilation required at downstream integration"
  dark:
    source: "manifest acquisition theme; owner compilation required at downstream integration"
components:
  supported:
    - Heading
    - Text
    - SearchInput
    - Select
    - Card
    - Grid
    - Button
    - Image
    - DatePicker
    - SegmentedControl
    - DescriptionList
    - Badge
    - Icon
    - ScrollView
    - FlatList
    - Popover
    - AppBar
    - Pressable
    - Link
    - Timeline
    - Navigator responsive headless tabs with master-detail Stacks
  gaps:
    - "Editing or removing a single contact or activity, and server-generated record identifiers or timestamps: DbFieldDefinition.defaultValue is a literal and @ankhorage/db-postgres emits it verbatim, so no generated uuid or insertion time exists. Owner: @ankhorage/contracts (db) with @ankhorage/db-postgres DDL and the @ankhorage/api executor."
    - "Phone numbers are passed to the tel: scheme exactly as stored (only trimmed); no published binding transform normalizes or strips visual separators, so the platform handler interprets them."
    - "Workspace selection, Preview, Create, notifications and avatar from the desktop reference have no owner-backed behavior and are not rendered."
    - "Zefix company DTOs have no phone, email, or company website fields; contact values are entered by the user and persisted in the Acquisition collections."
    - "Sidebar form and wordmark: the desktop original shows an icon-only rail with eight destinations and the AnkhorageStudio wordmark. The template keeps its two real routes, the labelled responsive sidebar (the published rail renders neither branding nor sidebar artwork) with the Acquisition wordmark and target mark."
    - "Detail tabs (Overview, Contacts, History, Next Step): no published in-page section navigation exists for these always-visible sections; no inert tabs are rendered."
    - "Company-level Call, Email, Schedule follow-up and overflow menu, the Autosaved indicator, the info action and a filter bar over the persisted list have no owner-backed data or behavior and are not rendered."
    - "History markers and kind labels: Timeline accepts icons, but project maps one path per field, so no per-kind icon or label can be derived from the stored activity kind."
    - "List rows keep name, UID, status, follow-up and website with a selection border; the original's column header and tinted selection fill are not composed."
screens:
  - id: acquisition
    purpose: "Search companies by name, UID or location with filters in one virtualized list."
    primaryAction: "Open a company detail route."
  - id: acquisition-company
    purpose: "Review the canonical company detail of one UID and add it to the Acquisition list."
    primaryAction: "Add to Acquisition list."
  - id: acquisition-list
    purpose: "Browse the persisted Acquisition list."
    primaryAction: "Open a list company detail route."
  - id: acquisition-list-company
    purpose: "Manage status, follow-up, conversation outcome, website, notes, contacts and activities of one company."
    primaryAction: "Save the next step."
assets:
  bundlePath: design-assets.json
  status: complete
  entries:
    - mediaId: acquisition-target
      role: icon
      sourcePath: assets/images/svg/acquisition-target.svg
      provenance: "Repository-authored generic acquisition mark; no company logo is implied."
      usages:
        - Navigator branding
    - mediaId: company-placeholder
      role: icon
      sourcePath: assets/images/svg/company-placeholder.svg
      provenance: "Repository-authored neutral fallback for Zefix results without a company image."
      usages:
        - selected-company headers
        - persisted company rows
        - company detail overview
    - mediaId: acquisition-sidebar-wave
      role: image
      sourcePath: assets/images/svg/acquisition-sidebar-wave.svg
      provenance: "Repository-authored re-creation of the violet sidebar artwork in the desktop reference."
      usages:
        - expanded sidebar background
    - mediaId: acquisition-desktop-reference
      role: screen-evidence
      sourcePath: assets/screens/acquisition-desktop-reference.png
      provenance: "Supplied locked 1586 x 992 Acquisition desktop original."
      dimensions: [1586, 992]
      usages:
        - design evidence only
validation:
  scope: composition
  gates:
    assetBundle: pass
    manifestDraft: pass
    release: fail
  blockers:
    - "Compact filter sheet needs @ankhorage/expo-runtime to provide the ZORA bottom-sheet capability."
findings: []
risks: []
openDecisions: []
userNotes:
  - "Development and production use separate Neon PostgreSQL databases and Neon Auth environments; Workers hosts production, and vendor credential ref zefix-credentials contains no secret payload."
  - "No raw Zefix credentials, live CRM/graph connection, database provisioning, or second mobile configuration."
---

# Acquisition design record

This is design evidence only. `createAppManifest.ts` remains the runtime authority.
