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
    contracts: 29.4.0
    navigator: 3.10.4
    runtime: 6.1.6
    zora: 32.8.2
  diagnostics:
    - "Published ZORA exposes Timeline, DataTable rich cells, controlled selection, and row activation."
    - "Published ZORA exposes responsive Navigator headless tabs and MasterDetail as direct owner-supported composition boundaries."
    - "Acquisition currently declares Zefix PublicREST search/UID operations in infra.apis with Basic credential reference zefix-credentials; no credential values."
    - "Acquisition selects Legend in-memory session state for compact pane selection; no follow-up or call result persistence is claimed."
    - "ZORA 32.8.2 is the current published package. It still marks AppBar as non-direct; ZORA #1682 merged after that release and must publish before the AppBar manifest node can be used."
  assumptions:
    - "Zefix result activation stores the released UID lookup result and switches the compact MasterDetail pane to detail."
    - "Production contains no fictional company, contact, or history records."
  ownerRuntimeDrift:
    - owner: "@ankhorage/navigator"
      path: "reactive current-route and breakpoint-aware detail projection"
      decision: "No correction required: the released MasterDetail activePane binding accepts Runtime session state for compact list/detail navigation."
    - owner: "@ankhorage/data-sources"
      path: "createZefixPublicRestApi"
      decision: "Published @ankhorage/data-sources 2.4.0 exports the canonical descriptor. The manifest consumes createZefixPublicRestApi directly and does not add a template-owned provider adapter."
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
    - "Zefix legal-form catalog operation is not exposed by createZefixPublicRestApi."
    - "Zefix company DTOs have no phone, email, or company website fields, and Link href has no manifest binding."
screens:
  - id: acquisition
    purpose: "Search a Zefix company by name or UID, filter supported fields, and review its real detail result."
    primaryAction: "Activate a Zefix result to open the responsive detail pane."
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
    - "ZORA #1682 must be published before AppBar can become the direct workspace-header manifest node; @ankhorage/zora 32.8.2 still marks it non-direct."
    - "Legal-form filter: @ankhorage/data-sources 2.4.0 has the upstream GET /api/v1/legalForm schema but createZefixPublicRestApi exposes only search and UID lookup. Add a read-only legal-form endpoint/capability so Templates can bind actual options and legalFormUid."
    - "Contact actions: @ankhorage/data-sources ZefixCompanyFull has no phone, email, or company website fields; @ankhorage/zora Link does not expose a bindable href. An owner-provided verified-contact source plus a bindable external-link action is required before Call, Email, and Website can be rendered truthfully."
findings: []
risks: []
openDecisions: []
userNotes:
  - "Development and production use separate Neon PostgreSQL databases and Neon Auth environments; Workers hosts production, and vendor credential ref zefix-credentials contains no secret payload."
  - "No raw Zefix credentials, live CRM/graph connection, database provisioning, or second mobile configuration."
---

# Acquisition design record

This is design evidence only. `createAppManifest.ts` remains the runtime authority.
