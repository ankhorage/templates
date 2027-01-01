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
  "implementationMap": [
    { "reference": "social-media-manager-onboarding-desktop-reference.png", "manifest": "screens.onboarding / onboarding-root", "composition": "Owner Screen, Heading, fields, optional connection card, and continuation action.", "remainingOwnerLimitation": "None." },
    { "reference": "social-media-manager-onboarding-mobile-reference.png", "manifest": "screens.onboarding / onboarding-root", "composition": "The same owner controls flow through the compact responsive navigator.", "remainingOwnerLimitation": "None." },
    { "reference": "calendar-week-desktop.png", "manifest": "calendarScreen / calendar-dashboard-calendar-column / calendar-schedule / calendar-publication-details", "composition": "The fitted compact week Calendar exposes week and agenda controls, arrow navigation and Today; host events render provider icons plus semantic publication-status badges. The Publishing Queue sits below it. The right column shows read-only selected-publication details and history, not the editable post shown in the PNG.", "remainingOwnerLimitation": "No missing ZORA Calendar presentation API is confirmed. Placing an editable selected post here would require the editor-selection lifecycle reserved for #1719." },
    { "reference": "calendar-week-mobile.png", "manifest": "calendarScreen / calendar-schedule / responsiveTable", "composition": "The same compact fitted week Calendar offers an agenda alternative for narrow presentation, while the existing queue and selected-event detail retain their host bindings and compact table layout.", "remainingOwnerLimitation": "None; ZORA 36.11.0 supplies the required Calendar presentation contract." },
    { "reference": "social-media-manager-content-reference.png", "manifest": "contentScreen / content-master-detail / content-overview-pane / content-draft-table", "composition": "The full-width overview uses the existing Content table and explicit content.activePane master selection; it does not retain a desktop split.", "remainingOwnerLimitation": "None." },
    { "reference": "social-media-manager-content-editor-reference.png", "manifest": "contentScreen / content-editor-pane / composerColumn", "composition": "The explicit detail selection presents a dedicated full-width autosaved editor with destination, media, preview, and publication-state regions; it does not rely on MasterDetail desktop projection.", "remainingOwnerLimitation": "None." },
    { "reference": "social-media-manager-composer-mobile-reference.png", "manifest": "contentScreen / content-editor-pane / content-composer-pane", "composition": "The same detail selection presents the compact autosaved composer and required approval action without a manual save action.", "remainingOwnerLimitation": "None." },
    { "reference": "social-media-manager-approvals-desktop-reference.png", "manifest": "approvalsScreen / approvals-master-detail", "composition": "Owner MasterDetail pairs the pending host approval table with the selected post and exact decision actions.", "remainingOwnerLimitation": "None." },
    { "reference": "social-media-manager-approvals-reference.png", "manifest": "approvalsScreen / approvals-back-compact", "composition": "Compact approval selection returns to the master pane and preserves the same selected host request.", "remainingOwnerLimitation": "None." },
    { "reference": "channels-desktop-reference.png", "manifest": "channelsScreen / channelListPane / channelDetailPane", "composition": "Responsive list/detail layout keeps supported provider accounts, health, reconnect, and disconnect bindings.", "remainingOwnerLimitation": "None." },
    { "reference": "channels-mobile-reference.png", "manifest": "channelsScreen / moreChildRoot", "composition": "Compact Channels remains a More child with owner back navigation and the host-backed account list.", "remainingOwnerLimitation": "None." },
    { "reference": "social-media-manager-assets-tip-reference.png", "manifest": "libraryScreen / libraryMasterPane / libraryDetailPane", "composition": "MediaExplorer, search, filters, upload, selection details, and real media actions stay host-bound.", "remainingOwnerLimitation": "None." },
    { "reference": "social-media-manager-assets-reference.png", "manifest": "libraryScreen / library-compact-selection", "composition": "Compact media grid and selected-asset controls reuse the owner explorer and the existing selection binding.", "remainingOwnerLimitation": "None." },
    { "reference": "social-media-manager-analytics-desktop-reference.png", "manifest": "analyticsScreen / analyticsFilters / analyticsResults", "composition": "Owner filters and result tables expose only provider-returned measurements for the selected destination or post.", "remainingOwnerLimitation": "None." },
    { "reference": "social-media-manager-analytics-mobile-reference.png", "manifest": "analyticsScreen / responsiveTable", "composition": "The same provider-bound result composition reflows without invented cross-channel metrics.", "remainingOwnerLimitation": "None." },
    { "reference": "social-media-manager-more-desktop-reference.png", "manifest": "moreScreen / moreOverview / more-destinations", "composition": "Owner cards, bundled artwork, and host-counted figures provide the desktop More destination overview.", "remainingOwnerLimitation": "None." },
    { "reference": "social-media-manager-more-mobile-reference.png", "manifest": "moreScreen / responsive tabs", "composition": "The compact root More tab presents the same real destinations and host-counted figures.", "remainingOwnerLimitation": "None." },
    { "reference": "social-media-manager-more-mobile-return-reference.png", "manifest": "moreScreen plus moreChildRoot", "composition": "More-child back bindings use navigator.back with /more fallback; no second primary navigation is created.", "remainingOwnerLimitation": "None." },
    { "reference": "social-media-manager-audit-desktop-reference.png", "manifest": "screens.audit / moreChildRoot", "composition": "Audit uses plain owner cards for declared capability information and the canonical More return path.", "remainingOwnerLimitation": "None." },
    { "reference": "social-media-manager-audit-mobile-reference.png", "manifest": "screens.audit / moreChildRoot", "composition": "The compact Audit path retains plain capability information and a More back affordance.", "remainingOwnerLimitation": "None." },
    { "reference": "social-media-manager-automation-desktop-reference.png", "manifest": "screens.automation / moreChildRoot", "composition": "Owner cards present the unavailable automation state without an inert workflow control.", "remainingOwnerLimitation": "None." },
    { "reference": "social-media-manager-automation-mobile-reference.png", "manifest": "screens.automation / moreChildRoot", "composition": "The compact unavailable state retains the canonical More return path without a pseudo-action.", "remainingOwnerLimitation": "None." }
  ],
  "continuationImplementationMap": [
    { "references": ["calendar-week-desktop.png", "calendar-week-mobile.png"], "actualChanges": "Added the reference gutters around the released Calendar, queue, history, and receipt composition. The Calendar uses ZORA 36.11.0 availableViews, arrow navigation, Today, compact density, provider icons, semantic status badges, and fitted responsive week presentation." },
    { "references": ["social-media-manager-content-reference.png", "social-media-manager-content-editor-reference.png", "social-media-manager-composer-mobile-reference.png"], "actualChanges": "Placed the existing status filter, search, and host-bound thumbnail table on a distinct subtle owner Card; retained the full-width editor and autosave bindings." },
    { "references": ["social-media-manager-approvals-desktop-reference.png", "social-media-manager-approvals-reference.png"], "actualChanges": "Adjusted released MasterDetail to the reference 60/40 desktop hierarchy and gave both approval regions distinct subtle owner surfaces." },
    { "references": ["channels-desktop-reference.png", "channels-mobile-reference.png"], "actualChanges": "Applied the reference list hierarchy through the released subtle master Card; provider, reconnect, and disconnect bindings remain unchanged." },
    { "references": ["social-media-manager-assets-tip-reference.png", "social-media-manager-assets-reference.png"], "actualChanges": "Added the responsive workspace gutter and a distinct selected-asset detail surface around the existing released MediaExplorer composition." },
    { "references": ["social-media-manager-analytics-desktop-reference.png", "social-media-manager-analytics-mobile-reference.png"], "actualChanges": "Grouped the released provider filters, selection, observation cards, and responsive tables within a padded analytics workspace." },
    { "references": ["social-media-manager-more-desktop-reference.png", "social-media-manager-more-mobile-reference.png", "social-media-manager-more-mobile-return-reference.png"], "actualChanges": "Placed the bundled-art destination cards and host-counted figures in a padded root More composition; existing More-child return bindings remain canonical." },
    { "references": ["social-media-manager-audit-desktop-reference.png", "social-media-manager-audit-mobile-reference.png"], "actualChanges": "Reflowed capability cards as a released responsive Card grid while retaining the More return state." },
    { "references": ["social-media-manager-automation-desktop-reference.png", "social-media-manager-automation-mobile-reference.png"], "actualChanges": "Applied the same unavailable-state Card treatment without adding an automation control." },
    { "references": ["social-media-manager-onboarding-desktop-reference.png", "social-media-manager-onboarding-mobile-reference.png"], "actualChanges": "The existing shared AppBar, narrow form hierarchy, optional connection card, and Continue action are retained; no unsupported setup state was added." }
  ],
  "assets": { "bundlePath": "design-assets.json", "status": "pass", "entries": "All listed PNGs are design evidence only; runtime media remains defined by the unchanged manifest." },
  "validation": {
    "scope": "audit",
    "status": "partial",
    "gates": ["22 approved mapped references inspected", "owner-api inspection: pass", "released owner composition updated while existing bindings remain unchanged"],
    "applicationGate": "not-assessable",
    "ownerRuntimeDrift": [],
    "blockers": ["The Calendar desktop reference shows an editable selected post, but this manifest declares only read-only selected-publication details on that route. The editor-selection lifecycle belongs to #1719 and is unchanged here."],
    "confirmedMissingOwnerCapabilities": []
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

## Theme follow-up — issue #1868

The preceding reference evidence documents the earlier violet-primary direction. The current manifest
uses the existing blue anchor `#2563EB` for primary actions and retains the approved `#6D28D9` as
the secondary palette anchor and navigation artwork color. Both modes use the released semantic
mapping; navigation uses violet step 800 in light mode and step 900 in dark mode, neutral step 50
for readable labels, and violet step 400 at 0.75 alpha for the selected background. This preserves
both label contrast and a distinguishable selected fill over the opaque navigation surface. The Connect account action
uses the solid primary treatment, while supporting actions retain their existing hierarchy.
Heading and Text inherit the default semantic content foreground rather than forcing the neutral
action role. The reference images were not regenerated and are not evidence of acceptance of this
new runtime palette.
