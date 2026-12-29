---
schema: zora-designer/v1
documentKind: configuration
status: resolved-with-gaps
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
    value: "Responsive MasterDetail with Runtime session state selecting the compact list or detail pane."
    origin: derived
derivation:
  provenance:
    contracts: 31.9.0
    navigator: 3.17.7
    runtime: 6.13.0
    expo-runtime: 11.9.2
    zora: 36.11.1
    data-sources: 2.17.1
  diagnostics:
    - "Published ZORA exposes Timeline, DataTable rich cells, controlled selection, and row activation."
    - "Published ZORA exposes responsive Navigator headless tabs and MasterDetail as direct owner-supported composition boundaries."
    - "Acquisition declares Zefix PublicREST search/UID operations in infra.apis with Basic credential reference zefix-credentials; no credential values."
    - "Acquisition declares one PostgreSQL data source (acquisition-db, adapter @ankhorage/db-postgres createNeonPostgresAdapter without adapter configuration) with the collections acquisition_companies (primary key uid), acquisition_contacts and acquisition_activities, and the internal REST API acquisition whose operations are generic database operations (company.list/get/create/update/delete, contact.list/create, activity.list/create). The collections are provisioned separately through the generic administration contract; this template performs no provisioning."
    - "Call and Email: each contact row binds a ZORA Link whose href is the published BindingExpression string composition tel: or mailto: followed by the stored phone or email (Contracts 29.11.0, Runtime 6.4.2). A missing, null, empty or blank value resolves to an empty href and a disabled Link, so no active link exists. On web ZORA Link renders a browser anchor; on native it calls Linking.openURL with the same href because Runtime assigns no press handler."
    - "Company image in the persisted list: DataTable image cells read only a row field, so the persisted list is a declarative repeat of Pressable rows over the confirmed company list result. Each row contains the Image with the neutral company-placeholder media reference, the stored name and UID, status, follow-up date and website Link; pressing the row opens the company detail through the existing get, contact list and activity list operations. ListItem is not a direct manifest node and is not used."
    - "Timeline identity: ZORA includes the published correction (33.1.0) for repeated item ids, so several activities on the same day render with stable, distinct entries. The template keeps the existing occurred_on projection; no artificial identifier is introduced."
    - "Selected company highlight: the persisted list row View binds borderColor to a published lookup over a filter of the repeated company against the existing list.activeUid Runtime state (length 1 resolves to the theme token primary, otherwise border). The row keeps a constant border width so the layout does not shift; no new state, handler or renderer is introduced."
    - "The Acquisition list screen is separate from the Zefix search screen. Zefix results are never persisted until the user adds one to the list; the Zefix UID is the natural primary key of a list record."
    - "Every save status (saving, saved, failed) derives from the confirmed result slot of the executed operation: a status is written as saved only when the result exists and as failed when it does not. Dependent reloads run only after confirmation."
    - "Contacts and activities are append-only: the published database executor requires an identifier for update and delete, and neither Runtime nor the database declaration can generate one. Activity dates are entered by the user; the history is ordered newest first by that date."
    - "ZORA publishes AppBar as a direct manifest node with branding, workspace, search, and actions slots; Contracts 29.6.1 UiNode.slots and Runtime 6.3.0 render them. The manifest assigns the branding slot and a sign-out button in the actions slot. Workspace selection, global search, Preview, Create, notifications, and the avatar from the desktop reference have no owner-backed behavior in this template and are not rendered, so no inert controls pretend to work."
    - "The legal-form Select filters the api.zefix.legal-form.list result to published identities and English labels, then projects { value: uid, label: name.en } with the released language fallbacks. The selected UID is Runtime session state and is sent as legalFormUid in the name search only while a legal form is selected; the Clear legal form button deletes that state so the parameter is omitted."
    - "Workspace composition: both screens carry the Acquisition page header; the Zefix search and its Canton, Legal form and Status filters form one Card. The persisted detail has a company header (image, name, UID, legal seat, website Link, status Badge, Remove action) and a two-column Grid with Company Basics and Contacts beside History and Next Step."
    - "Company Basics is a published DescriptionList on both screens, bound through array and object BindingExpressions to the same record or Zefix fields as before. Call result is a published SegmentedControl over the same four stored values and draft state, inside a horizontal ScrollView because the group does not wrap."
    - "Contact rows bind the Call and Email Link label to the stored phone or email (No phone, No email when missing); the tel: and mailto: href and disabled bindings are unchanged."
    - "Section, row and Link icons are named Ionicons; the bundled artwork is four repository SVGs."
    - "Sidebar artwork: acquisition-sidebar-wave.svg was drawn by hand as vector paths and gradients from the sidebar area of the desktop reference. It is a re-creation, not the original artwork file, and is assigned to appearance.sidebarBackground, which only the expanded sidebar renders. It was compared as a standalone rendering only, not inside the running app."
    - "Session guard: the workspace route declares the authenticated guard and sign-in is the only public route; there is no sign-up route. Re-evaluating the guard after a session change needs Navigator 3.17.7 and holding content until the first session check needs Expo Runtime 11.9.2. Sign-out is a button in the AppBar actions slot of both workspace screens and returns to sign-in once auth.signOut succeeds. The guard protects navigation only; data access is authorized by the host."
    - "Production domain acquisition.ankhorage.com is declared on the Workers runtime; DNS and deployment are not performed by this template."
    - "Visual comparison used the bundled desktop original only. The annotated mapping and the native mobile proposal were not accessible, so the compact layout follows Grid and wrap stacking and is not compared with that proposal. No browser or device rendering was performed."
  assumptions:
    - "Zefix result activation stores the released UID lookup result and switches the compact MasterDetail pane to detail."
    - "Production contains no fictional company, contact, or history records."
  ownerRuntimeDrift:
    - owner: "@ankhorage/navigator"
      path: "reactive current-route and breakpoint-aware detail projection"
      decision: "No correction required: the released MasterDetail activePane binding accepts Runtime session state for compact list/detail navigation."
    - owner: "@ankhorage/data-sources"
      path: "createZefixPublicRestApi"
      decision: "Published @ankhorage/data-sources 2.5.0 exports the canonical descriptor, including the legal-form operation. The manifest consumes createZefixPublicRestApi directly and does not add a template-owned provider adapter."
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
    - DataTable
    - Pressable
    - Link
    - MasterDetail
    - Timeline
    - Navigator responsive headless tabs
  gaps:
    - "Editing or removing a single contact or activity, and server-generated record identifiers or timestamps: DbFieldDefinition.defaultValue is a literal and @ankhorage/db-postgres emits it verbatim, so no generated uuid or insertion time exists. Owner: @ankhorage/contracts (db) with @ankhorage/db-postgres DDL and the @ankhorage/api executor."
    - "Phone numbers are passed to the tel: scheme exactly as stored (only trimmed); no published binding transform normalizes or strips visual separators, so the platform handler interprets them."
    - "AppBar workspace and search: no owner-backed workspace, global-search, preview, create or notification behavior exists for this template; those regions stay unassigned and the actions slot holds only sign-out."
    - "Zefix company DTOs have no phone, email, or company website fields; contact values are entered by the user and persisted in the Acquisition collections."
    - "Sidebar form and wordmark: the desktop original shows an icon-only rail with eight destinations and the AnkhorageStudio wordmark. The template keeps its two real routes, the labelled responsive sidebar (the published rail renders neither branding nor sidebar artwork) and its existing Ankhorage Flow branding."
    - "Detail tabs (Overview, Contacts, History, Next Step): no published in-page section navigation exists for these always-visible sections; no inert tabs are rendered."
    - "Company-level Call, Email, Schedule follow-up and overflow menu, row checkboxes, the Autosaved indicator, the info action and a filter bar over the persisted list have no owner-backed data or behavior and are not rendered."
    - "History markers and kind labels: Timeline accepts icons, but project maps one path per field, so no per-kind icon or label can be derived from the stored activity kind."
    - "List rows keep name, UID, status, follow-up and website with a selection border; the original's Company and Website column header and tinted selection fill are not composed."
screens:
  - id: acquisition
    purpose: "Search a Zefix company by name or UID, filter supported fields, review its real detail result, and add it to the Acquisition list."
    primaryAction: "Activate a Zefix result to open the responsive detail pane."
  - id: acquisition-list
    purpose: "Manage the persisted Acquisition list: company status, follow-up date, conversation outcome, website, notes, contact persons and chronological activities."
    primaryAction: "Activate a list company to open its responsive detail pane."
assets:
  bundlePath: design-assets.json
  status: complete
  entries:
    - mediaId: acquisition-target
      role: icon
      sourcePath: assets/images/svg/acquisition-target.svg
      provenance: "Repository-authored generic acquisition mark; no company logo is implied."
      usages:
        - acquisition mark
    - mediaId: company-placeholder
      role: icon
      sourcePath: assets/images/svg/company-placeholder.svg
      provenance: "Repository-authored neutral fallback for Zefix results without a company image."
      usages:
        - selected-company headers
        - persisted company rows
        - company detail overview
    - mediaId: acquisition-flow-mark
      role: icon
      sourcePath: assets/images/svg/acquisition-flow-mark.svg
      provenance: "Authorized Ankhorage Flow mark reused from the repository-owned Social Media Manager template."
      usages:
        - Navigator branding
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
    release: pass
  blockers: []
findings: []
risks: []
openDecisions: []
userNotes:
  - "Development and production use separate Neon PostgreSQL databases and Neon Auth environments; Workers hosts production, and vendor credential ref zefix-credentials contains no secret payload."
  - "No raw Zefix credentials, live CRM/graph connection, database provisioning, or second mobile configuration."
---

# Acquisition design record

This is design evidence only. `createAppManifest.ts` remains the runtime authority.
