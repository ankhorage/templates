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
    contracts: 29.9.0
    navigator: 3.10.9
    runtime: 6.3.4
    zora: 32.9.4
    data-sources: 2.5.5
    api: 0.10.0
    projects: 1.3.0
    expo-runtime: 10.1.3
  diagnostics:
    - "Published ZORA exposes Timeline, DataTable rich cells, controlled selection, and row activation."
    - "Published ZORA exposes responsive Navigator headless tabs and MasterDetail as direct owner-supported composition boundaries."
    - "Acquisition declares Zefix PublicREST search/UID operations in infra.apis with Basic credential reference zefix-credentials; no credential values."
    - "Acquisition declares one PostgreSQL data source (acquisition-db, adapter @ankhorage/db-postgres createNeonPostgresAdapter without adapter configuration) with the collections acquisition_companies (primary key uid), acquisition_contacts and acquisition_activities, and the internal REST API acquisition whose operations are generic database operations (company.list/get/create/update/delete, contact.list/create, activity.list/create). The collections are provisioned separately through the generic administration contract; this template performs no provisioning."
    - "The Acquisition list screen is separate from the Zefix search screen. Zefix results are never persisted until the user adds one to the list; the Zefix UID is the natural primary key of a list record."
    - "Every save status (saving, saved, failed) derives from the confirmed result slot of the executed operation: a status is written as saved only when the result exists and as failed when it does not. Dependent reloads run only after confirmation."
    - "Contacts and activities are append-only: the published database executor requires an identifier for update and delete, and neither Runtime nor the database declaration can generate one. Activity dates are entered by the user; the history is ordered newest first by that date."
    - "ZORA publishes AppBar as a direct manifest node with branding, workspace, search, and actions slots; Contracts 29.6.1 UiNode.slots and Runtime 6.3.0 render them. The manifest assigns only the branding slot. Workspace selection, global search, Preview, Create, notifications, and the avatar from the desktop reference have no owner-backed behavior in this template and are not rendered, so no inert controls pretend to work."
    - "The legal-form Select filters the api.zefix.legal-form.list result to published identities and English labels, then projects { value: uid, label: name.en } with the released language fallbacks. The selected UID is Runtime session state and is sent as legalFormUid in the name search only while a legal form is selected; the Clear legal form button deletes that state so the parameter is omitted."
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
    - RadioGroup
    - DataTable
    - MasterDetail
    - Timeline
    - Navigator responsive headless tabs
  gaps:
    - "Call and Email: Link href is bindable, but no published BindingExpression composes a value with a scheme prefix (tel:, mailto:) and no published capability opens such a URL. Owner: @ankhorage/contracts BindingExpression plus @ankhorage/runtime resolver (string composition), or an external-open capability in @ankhorage/expo-runtime. The Website Link is bound to the stored website value."
    - "Editing or removing a contact or activity, and server-generated record identifiers or timestamps: DbFieldDefinition.defaultValue is a literal and @ankhorage/db-postgres emits it verbatim, so no generated uuid or insertion time exists. Owner: @ankhorage/contracts (db) with @ankhorage/db-postgres DDL and the @ankhorage/api executor."
    - "Company image in the persisted list: DataTableCellSpec 'image' reads its source only from a row field, and persisted rows carry no image field. No published BindingExpression injects a static value or MediaAssetReference into projected rows, and ZORA Image renders nothing for an undefined source, so the neutral company-placeholder cannot be shown per row. Owner: @ankhorage/zora (DataTableCellSpec image accepting a static MediaAssetReference, which Runtime media resolution already replaces), or @ankhorage/contracts BindingExpression with the @ankhorage/runtime resolver (static fields in project). The placeholder remains in the company detail."
    - "Unique Timeline item identity for several activities on one day: TimelineManifestItem.id is required and the only published projection (BindingExpression project) copies one existing record path. Activities carry no unique field (occurred_on repeats per day), and no published expression composes an identity or exposes an item index. Owner: @ankhorage/contracts (db field generation) with @ankhorage/db-postgres and @ankhorage/api, or a composed-identity/index expression in @ankhorage/contracts BindingExpression with the @ankhorage/runtime resolver. No artificial identifier is introduced."
    - "AppBar workspace, search, and actions: no owner-backed workspace, global-search, preview, create, notification, or account behavior exists for this template; those regions stay unassigned."
    - "Zefix company DTOs have no phone, email, or company website fields; contact values are entered by the user and persisted in the Acquisition collections."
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
    - mediaId: acquisition-flow-mark
      role: icon
      sourcePath: assets/images/svg/acquisition-flow-mark.svg
      provenance: "Authorized Ankhorage Flow mark reused from the repository-owned Social Media Manager template."
      usages:
        - Navigator branding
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
    release: blocked
  blockers:
    - "Call and Email actions: see components.gaps; they remain unbound until the owner-published string composition or external-open capability exists."
    - "Contact and activity editing or removal: see components.gaps; the collections stay append-only until a generated identifier exists."
findings: []
risks: []
openDecisions: []
userNotes:
  - "Development and production use separate Neon PostgreSQL databases and Neon Auth environments; Workers hosts production, and vendor credential ref zefix-credentials contains no secret payload."
  - "No raw Zefix credentials, live CRM/graph connection, database provisioning, or second mobile configuration."
---

# Acquisition design record

This is design evidence only. `createAppManifest.ts` remains the runtime authority.
