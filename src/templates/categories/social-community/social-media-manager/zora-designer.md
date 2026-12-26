---
{
  "schema": "zora-designer/v1",
  "documentKind": "audit",
  "status": "audited",
  "language": "en",
  "source": {
    "mode": "template",
    "inputs": [
      "Issue #1667 and PR #1669 owner design review: restore the earlier rich editorial visual direction without changing the Social Media Manager manifest or behavior.",
      "The complete AppManifest remains the runtime authority; this document does not add functionality, bindings, providers, or persistence."
    ],
    "evidence": ["createAppManifest.ts", "design-assets.json", "assets/screens/*.png"],
    "limitations": [
      "The installed owner inspection confirmed @ankhorage/color-theory@0.5.0, @ankhorage/contracts@31.3.0, and @ankhorage/zora@36.6.0 after the locked dependency set was restored.",
      "Reference images describe composition only. They do not prove runtime behavior, responsive rendering, authentication, provider connection, or publication delivery."
    ]
  },
  "config": {
    "category": { "value": "social_community", "origin": "project" },
    "platform": { "value": "responsive web, Android, and iOS", "origin": "project" },
    "viewport": { "value": { "desktop": "1672x941", "mobile": "910x1728" }, "origin": "observed" },
    "primaryColor": { "value": "#6D28D9", "origin": "user" },
    "harmony": { "value": "approved indigo and lavender direction", "origin": "user" },
    "typography": { "value": "one compact sans-serif hierarchy with consistent weights and 16px body copy", "origin": "derived" },
    "navigator": { "value": "Calendar, Content, Approvals, and More are compact root tabs; desktop exposes the same existing destinations in its sidebar", "origin": "derived" }
  },
  "derivation": {
    "provenance": ["createAppManifest.ts route and binding inspection", "owner design review"],
    "diagnostics": [],
    "assumptions": ["Reference state labels mirror host-authoritative publication data and never create editable client state."],
    "unsupported": ["Automation is unavailable; reference imagery presents availability without inventing a working automation action."],
    "ownerRuntimeDrift": []
  },
  "components": {
    "stateRequirements": [
      "Composer edits are autosaved; no manual Save draft action is represented.",
      "A post is submitted to the host for its required approval workflow; approval is resolved only in Approvals.",
      "Visible publication labels are Draft, Awaiting approval, Scheduled, and Published host states, not editable controls.",
      "Channels name only supported providers: Instagram, LinkedIn, Facebook Pages, and Pinterest."
    ],
    "recipeDecisions": { "content": "DataTable retained", "approvals": "MasterDetail retained" }
  },
  "screens": [
    { "route": "/onboarding", "desktop": "assets/screens/social-media-manager-onboarding-desktop-reference.png", "mobile": "assets/screens/social-media-manager-onboarding-mobile-reference.png", "purpose": "Actual local fields and optional account connection; no durable setup progress, workspace management, or publishing preferences." },
    { "route": "/calendar", "desktop": "assets/screens/calendar-week-desktop.png", "mobile": "assets/screens/calendar-week-mobile.png", "purpose": "Calendar and publishing queue showing host-authoritative publication states." },
    { "route": "/content", "desktop": "assets/screens/social-media-manager-content-reference.png", "mobile": "assets/screens/social-media-manager-composer-mobile-reference.png", "purpose": "Content table and autosaved composer with channel and destination selection." },
    { "route": "/content editor", "desktop": "assets/screens/social-media-manager-content-editor-reference.png", "mobile": "assets/screens/social-media-manager-composer-mobile-reference.png", "purpose": "Autosave and request-for-approval presentation; no manual save or editable publication status." },
    { "route": "/approvals", "desktop": "assets/screens/social-media-manager-approvals-desktop-reference.png", "mobile": "assets/screens/social-media-manager-approvals-reference.png", "purpose": "Retained MasterDetail review of the exact post, destination, and approval decision." },
    { "route": "/channels", "desktop": "assets/screens/channels-desktop-reference.png", "mobile": "assets/screens/channels-mobile-reference.png", "purpose": "Supported account providers only." },
    { "route": "/library", "desktop": "assets/screens/social-media-manager-assets-tip-reference.png", "mobile": "assets/screens/social-media-manager-assets-reference.png", "purpose": "Media library." },
    { "route": "/analytics", "desktop": "assets/screens/social-media-manager-analytics-desktop-reference.png", "mobile": "assets/screens/social-media-manager-analytics-mobile-reference.png", "purpose": "Provider-native observations for one selected destination." },
    { "route": "/more", "desktop": "assets/screens/social-media-manager-more-desktop-reference.png", "mobile": "assets/screens/social-media-manager-more-mobile-reference.png", "purpose": "Compact root tab for the remaining destinations." },
    { "route": "/audit", "desktop": "assets/screens/social-media-manager-audit-desktop-reference.png", "mobile": "assets/screens/social-media-manager-audit-mobile-reference.png", "purpose": "Plain availability information with the AppBar back affordance to More." },
    { "route": "/automation", "desktop": "assets/screens/social-media-manager-automation-desktop-reference.png", "mobile": "assets/screens/social-media-manager-automation-mobile-reference.png", "purpose": "Unavailable state with the AppBar back affordance to More; no pseudo-action." },
    { "route": "/more return", "desktop": "assets/screens/social-media-manager-more-mobile-return-reference.png", "mobile": "assets/screens/social-media-manager-more-mobile-return-reference.png", "purpose": "Explicit More root return-path evidence." }
  ],
  "assets": { "bundlePath": "design-assets.json", "status": "pass", "entries": "All listed PNGs are design evidence only; runtime media remains defined by the unchanged manifest." },
  "validation": {
    "scope": "audit",
    "status": "partial",
    "gates": ["reference asset bundle: pass", "owner-api inspection: pass", "manifest and bindings: intentionally unmodified"],
    "applicationGate": "not-assessable",
    "ownerRuntimeDrift": [],
    "blockers": ["Owner design approval of these revised reference assets."]
  },
  "findings": [
    "One Social Media Manager brand, icon treatment, typography scale, lavender surface system, imagery, and responsive shell is used throughout.",
    "References preserve the previous high-density visual direction while removing Ankhorage Flow branding, unsupported navigation, and unsupported providers from the revised composition.",
    "More is a root compact tab; its Audit and Automation child references visibly return to More."
  ],
  "risks": ["Reference images do not validate runtime layout, responsive rendering, or publication delivery."],
  "openDecisions": ["Owner design approval."],
  "userNotes": []
}
---

# Social Media Manager reference revision

The reference set is intentionally design evidence, not a proposed product expansion. It restores the earlier high-density editorial direction—imagery, provider icons, layered cards, rich tables and composed responsive surfaces—while presenting only existing Social Media Manager behavior: supported providers, host-owned publication states, autosave, exact destination selection, and mandatory approval.

Every desktop and mobile reference uses the same indigo/lavender shell, Social Media Manager name, typography scale, image treatment, icon vocabulary, and navigation. Desktop uses its existing sidebar; compact navigation has the root tabs Calendar, Content, Approvals, and More. More is never presented as a Calendar child. Audit and Automation are More children and use the AppBar back affordance to return there.

The Content table and Approvals MasterDetail remain the approved compositions. The composer shows automatic saving and an approval request, never a manual save action or an editable publication status. Onboarding exposes only the existing local fields and optional provider connection. Audit is plain capability information; Automation plainly states that it is unavailable.
