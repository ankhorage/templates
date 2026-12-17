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
    zora: 32.9.0
    data-sources: 2.5.0
    projects: 1.2.0
  diagnostics:
    - "Published ZORA exposes Timeline, DataTable rich cells, controlled selection, and row activation."
    - "Published ZORA exposes responsive Navigator headless tabs and MasterDetail as direct owner-supported composition boundaries."
    - "Acquisition currently declares Zefix PublicREST search/UID operations in infra.apis with Basic credential reference zefix-credentials; no credential values."
    - "Acquisition selects Legend in-memory session state for compact pane selection; no follow-up or call result persistence is claimed."
    - "ZORA 32.9.0 publishes AppBar as a direct manifest node with branding, workspace, search, and actions slot metadata. Contracts 29.4.0 UiNode and Runtime 6.1.6 define no manifest syntax that assigns children to those slots; Runtime would render children only in the AppBar center region. The manifest therefore declares no AppBar node instead of guessing a slot encoding."
    - "@ankhorage/data-sources 2.5.0 publishes the read-only Zefix legal-form operation through createZefixPublicRestApi (api.zefix.legal-form.list), and @ankhorage/projects 1.2.0 publishes the matching projects.zefix.legal-forms.list capability. The infra.apis.zefix descriptor already carries the operation."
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
    - "Legal-form options: the released legal-form list returns { uid, id, name, shortName } items, while Select options bindings require { value, label } items. Binding expressions have no item projection, so the filter cannot be populated without inventing labels."
    - "AppBar branding, workspace, search, and actions slots cannot be assigned from a manifest node with the released Contracts and Runtime."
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
    - "AppBar: ZORA 32.9.0 publishes the direct manifest node and its branding, workspace, search, and actions slots, but @ankhorage/contracts 29.4.0 UiNode and @ankhorage/runtime 6.1.6 define no slot assignment for node children. Owner support in Contracts and Runtime is required before the workspace header can be composed from the desktop reference."
    - "Legal-form filter: the operation is released (@ankhorage/data-sources 2.5.0 api.zefix.legal-form.list; @ankhorage/projects 1.2.0 projects.zefix.legal-forms.list), but bindings cannot project its { uid, name } items into Select { value, label } options. Owner support for an options projection is required before the filter and legalFormUid can be bound; the Select stays disabled."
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
