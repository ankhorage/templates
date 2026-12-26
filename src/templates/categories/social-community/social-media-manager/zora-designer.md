---
{
  "schema": "zora-designer/v1",
  "documentKind": "audit",
  "status": "audited",
  "language": "en",
  "source": {
    "mode": "template",
    "inputs": [
      "Issues #814 and #815: portable Social Media Manager template bound to the released Projects Social Manager host.",
      "Approved desktop and mobile visual target: assets/screens/social-media-manager-approved-reference.png",
      "Issue #1386: Calendar and Publishing Queue bound to the released Projects Social Manager host.",
      "Approved desktop visual target: assets/screens/calendar-week-desktop.png",
      "Approved mobile visual target: assets/screens/calendar-week-mobile.png",
      "Deterministic recognition ran on both approved references with low aggregate confidence (desktop 0.1121, compact 0.1596) and a MasterDetail root candidate score of 1.0. The responsive View remains the appropriate supported layout because MasterDetail would hide the existing Composer or side column on compact screens without a permitted navigation path. Unresolved regions were refined through the Calendar, DataTable, and Composer responsibilities.",
      "Issue #1389: Channels desktop and compact mobile references in assets/screens/channels-*-reference.png.",
      "Deterministic recognition baseline: ../../../../../artifacts/social-media-manager/recognition/approved-reference.json",
      "Issue #1392: one responsive Navigator-owned Flow shell with compact More selection and selected-item proxies.",
      "Issue #1441: published Navigator 3.13.0 resolves the media-backed sidebar background and inline NavigationBranding; the shell uses the supplied decorative SVG asset rather than a screenshot.",
      "Deterministic recognition of assets/screens/social-media-manager-more-mobile-reference.png retained the supplied compact More structure as evidence; route semantics resolve the low-confidence visual matches.",
      "Issue #1440: Content Hub and shared post editor composition reconstructed from assets/screens/social-media-manager-content-reference.png and assets/screens/social-media-manager-content-editor-reference.png using released @ankhorage/zora owner metadata."
    ],
    "evidence": [
      "createAppManifest.ts",
      "test/social-media-manager.test.ts",
      {
        "id": "social-media-manager-approved-reference",
        "path": "assets/screens/social-media-manager-approved-reference.png",
        "kind": "user-approved desktop and mobile visual reference",
        "dimensions": { "width": 1672, "height": 941 },
        "sha256": "f88f2eb5dcf84b904048244f25309d62436250c54f175feb53919b24620fec3f"
      },
      {
        "id": "social-media-manager-approved-recognition",
        "path": "../../../../../artifacts/social-media-manager/recognition/approved-reference.json",
        "kind": "deterministic Sharp and OpenCV structural recognition evidence",
        "notes": "MasterDetail root is high confidence; low-confidence subregions and ranked alternatives are retained for semantic reconstruction."
      },
      {
        "id": "calendar-week-desktop",
        "path": "assets/screens/calendar-week-desktop.png",
        "kind": "user-approved desktop Calendar and Publishing Queue reference",
        "dimensions": { "width": 1672, "height": 941 },
        "sha256": "b32a7fa483616e6b89f3735cd836bbc69cec04ad9390ad009ffbdd5cd0d467d7"
      },
      {
        "id": "calendar-week-mobile",
        "path": "assets/screens/calendar-week-mobile.png",
        "kind": "user-approved compact Calendar and Publishing Queue reference",
        "dimensions": { "width": 910, "height": 1728 }
      },
      {
        "id": "channels-desktop-reference",
        "path": "assets/screens/channels-desktop-reference.png",
        "kind": "user-approved Channels desktop visual reference",
        "dimensions": { "width": 1672, "height": 941 },
        "sha256": "27723599f2b19d486aca05b6ed2d148aa72d4e454a025fd09630a8978fbcac52"
      },
      {
        "id": "channels-mobile-reference",
        "path": "assets/screens/channels-mobile-reference.png",
        "kind": "user-approved Channels compact mobile visual reference",
        "dimensions": { "width": 910, "height": 1728 },
        "sha256": "532225545a6926cc02a54f2e2657f398b04d9b8d22512c5b0b4d47fdec756f07",
        "notes": "Recognition completed with low confidence; issue #1389 and installed owner metadata resolve the DataTable and MasterDetail semantics."
      },
      {
        "id": "social-media-manager-more-mobile-reference",
        "path": "assets/screens/social-media-manager-more-mobile-reference.png",
        "kind": "user-approved compact More visual reference",
        "dimensions": { "width": 910, "height": 1728 },
        "sha256": "826d4b67b7c294d19b1db8299473136c2e0accae8d8267103f732f4282194492",
        "notes": "Recognition used @ankhorage/zora 33.7.1 and Contracts 29.22.2; semantic destination rows resolve to released Buttons with Navigator route bindings."
      }
    ],
    "limitations": [
      "The manifest declares the released Projects 0.11.2 internal REST operation surface. Provider credentials remain host-owned and never enter the manifest or client bundle.",
      "Released Navigator headless tabs do not render route icons, so the sidebar and bottom navigation show labels only. Released ZORA Calendar requires 96px per displayed day, so the week view shows only the days that fit its column (five at 1672px, three at 390px) and the Previous/Next controls move the visible week.",
      "Published @ankhorage/expo-runtime@10.7.22 serializes local UploadAsset values into the declared Projects base64 body for both local and authenticated operation transports. Projects media list/read responses provide the authoritative name, which MediaExplorer projects and the manifest filters by exact name through the released binding operations. The independent thumbnail blocker remains: the released binding model cannot invoke the authenticated content operation dynamically for each MediaExplorer item, so list thumbnails remain unavailable without a Projects or Runtime owner API."
      "The declared drafts.list response exposes each draft with the publication attempts the Projects host attaches to it. Post details list those attempts as published; Content Hub table rows come from content.list, and this template invents no publication fields.",
      "ZORA MasterDetail owns compact pane selection and desktop split proportions, but its released public props have no breakpoint-specific child visibility. The compact Back to content action remains necessary for host-owned pane navigation and cannot be hidden only on desktop without a ZORA owner API; the template does not add custom responsive styling."
    ]
  },
  "config": {
    "category": {
      "value": "social_community",
      "origin": "user"
    },
    "platform": {
      "value": "web, Android, and iOS",
      "origin": "user"
    },
    "viewport": {
      "value": {
        "mobile": "390x844",
        "desktop": "responsive"
      },
      "origin": "inferred"
    },
    "approvedVisualReference": {
      "value": [
        "assets/screens/social-media-manager-approved-reference.png",
        "assets/screens/calendar-week-desktop.png",
        "assets/screens/calendar-week-mobile.png",
        "assets/screens/channels-desktop-reference.png",
        "assets/screens/channels-mobile-reference.png",
        "assets/screens/social-media-manager-content-reference.png",
        "assets/screens/social-media-manager-content-editor-reference.png",
        "assets/screens/social-media-manager-approvals-reference.png",
        "assets/screens/social-media-manager-more-mobile-reference.png",
        "assets/screens/social-media-manager-assets-reference.png",
        "assets/screens/social-media-manager-assets-tip-reference.png"
      ],
      "origin": "user",
      "scope": "authoritative desktop and mobile target; not a runtime image asset"
    },
    "primaryColor": {
      "value": "#6D28D9",
      "origin": "user"
    },
    "harmony": {
      "value": "analogous",
      "origin": "derived"
    },
    "themeCoverage": {
      "value": "light and dark manifest themes",
      "origin": "derived"
    },
    "navigator": {
      "value": "native stack with a headless bottom workspace navigator",
      "origin": "derived"
    }
  },
  "derivation": {
    "provenance": [
      "@ankhorage/contracts@29.22.2",
      "@ankhorage/projects@0.11.0",
      "@ankhorage/navigator@3.13.0",
      "@ankhorage/runtime@6.5.15",
      "@ankhorage/zora@33.7.1",
      "@ankhorage/utility@0.5.5 recognition pipeline with sharp@0.35.6 and @techstark/opencv-js@5.0.0-release.1"
    ],
    "diagnostics": [],
    "assumptions": [
      "Channel previews, publication status, history, and receipts display only host-authoritative results; no business state is simulated in client state."
    ],
    "unsupported": [
      "Advanced authoring and FlowCanvas remain outside this template. Real-provider acceptance remains outstanding; only deterministic local provider fixtures are authorized."
    ],
    "ownerRuntimeDrift": []
  },
  "tokens": {},
  "components": {
    "stateRequirements": [
      "Projects internal REST operations own drafts, immutable revisions, approvals, scheduling, cancellation, receipts, history, provider previews, and analytics."
    ],
    "recipeDecisions": {}
  },
  "screens": [
    "onboarding",
    "calendar",
    "library",
    "content",
    "more",
    "approvals",
    "analytics",
    "audit",
    "automation",
    "channels"
  ],
  "assets": {
    "bundlePath": null,
    "status": "pass",
    "entries": [
      {
        "id": "social-media-manager-approved-reference",
        "role": "screen evidence",
        "path": "assets/screens/social-media-manager-approved-reference.png",
        "dimensions": { "width": 1672, "height": 941 },
        "provenance": "User-supplied approved Social Media Manager design",
        "visualReview": "Authoritative comparison target for desktop and mobile; intentionally not a runtime media region."
      },
      {
        "id": "calendar-week-desktop",
        "role": "screen evidence",
        "path": "assets/screens/calendar-week-desktop.png",
        "dimensions": { "width": 1672, "height": 941 },
        "provenance": "User-supplied approved desktop Calendar and Publishing Queue design",
        "visualReview": "Authoritative desktop comparison target; intentionally not a runtime media region."
      },
      {
        "id": "calendar-week-mobile",
        "role": "screen evidence",
        "path": "assets/screens/calendar-week-mobile.png",
        "dimensions": { "width": 910, "height": 1728 },
        "provenance": "User-supplied approved compact Calendar and Publishing Queue design",
        "visualReview": "Authoritative compact comparison target; intentionally not a runtime media region."
      },
      {
        "id": "channels-desktop-reference",
        "role": "screen evidence",
        "path": "assets/screens/channels-desktop-reference.png",
        "dimensions": { "width": 1672, "height": 941 },
        "provenance": "User-supplied approved Channels desktop design",
        "visualReview": "DataTable and selected host connection detail; intentionally not a runtime media region."
      },
      {
        "id": "channels-mobile-reference",
        "role": "screen evidence",
        "path": "assets/screens/channels-mobile-reference.png",
        "dimensions": { "width": 910, "height": 1728 },
        "provenance": "User-supplied approved Channels compact mobile design",
        "visualReview": "MasterDetail compact selection and detail actions; intentionally not a runtime media region."
      },
      {
        "id": "social-media-manager-content-reference",
        "role": "screen evidence",
        "path": "assets/screens/social-media-manager-content-reference.png",
        "dimensions": { "width": 910, "height": 1727 },
        "provenance": "User-supplied approved compact Content design",
        "visualReview": "Content Hub comparison target; intentionally not a runtime media region."
      },
      {
        "id": "social-media-manager-content-editor-reference",
        "role": "screen evidence",
        "path": "assets/screens/social-media-manager-content-editor-reference.png",
        "dimensions": { "width": 1672, "height": 941 },
        "provenance": "User-supplied approved desktop Content Editor design",
        "visualReview": "Content editor comparison target; intentionally not a runtime media region."
      },
      {
        "id": "social-media-manager-approvals-reference",
        "role": "screen evidence",
        "path": "assets/screens/social-media-manager-approvals-reference.png",
        "dimensions": { "width": 910, "height": 1728 },
        "provenance": "User-supplied approved compact Approvals design",
        "visualReview": "Approvals comparison target; intentionally not a runtime media region."
      },
      {
        "id": "social-media-manager-more-mobile-reference",
        "role": "screen evidence",
        "path": "assets/screens/social-media-manager-more-mobile-reference.png",
        "dimensions": { "width": 910, "height": 1728 },
        "provenance": "User-supplied approved compact More design",
        "visualReview": "More destination comparison target; intentionally not a runtime media region."
      },
      {
        "id": "social-media-manager-assets-reference",
        "role": "screen evidence",
        "path": "assets/screens/social-media-manager-assets-reference.png",
        "dimensions": { "width": 911, "height": 1727 },
        "provenance": "User-supplied approved compact Assets design",
        "visualReview": "Assets comparison target; intentionally not a runtime media region."
      },
      {
        "id": "social-media-manager-assets-tip-reference",
        "role": "screen evidence",
        "path": "assets/screens/social-media-manager-assets-tip-reference.png",
        "dimensions": { "width": 1672, "height": 941 },
        "provenance": "User-supplied approved desktop Assets detail design",
        "visualReview": "Assets detail comparison target; intentionally not a runtime media region."
      }
    ]
  },
  "validation": {
    "scope": "audit",
    "status": "partial",
    "gates": [
      "portable manifest: pass",
      "Projects operation declaration: pass",
      "Projects 0.11.2 exact packed-candidate materialization: pass",
      "generated Expo Web bundle: pass",
      "local fixture provider delivery: pass",
      "FlowCanvas: blocked",
      "executable app generation: pass"
    ],
    "applicationGate": "pass",
    "ownerRuntimeDrift": [],
    "blockers": [
      "manual owner design acceptance of the exact generated Expo Web application",
      "real-provider acceptance after credential security approval",
      "Published @ankhorage/zora/flow FlowCanvas API for deferred advanced authoring"
    ]
  },
  "audit": {
    "status": "partial",
    "score": null,
    "coverage": 0,
    "coverageLabel": "low",
    "provisional": true,
    "applicableWeight": 100,
    "assessedWeight": 0,
    "earnedWeight": 0,
    "rounding": "half-up",
    "confidence": {
      "value": null,
      "label": null
    },
    "possibleRange": {
      "lower": 0,
      "upper": 100
    },
    "releaseGate": "not-assessable",
    "releaseGateCriteria": [
      {
        "id": "RG01",
        "name": "core-task-operability",
        "applicable": true,
        "status": "not-assessable",
        "evidenceIds": [],
        "reason": "",
        "criteria": [
          {
            "id": "primary-task-reachable-and-completable",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          },
          {
            "id": "required-controls-operable",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          },
          {
            "id": "state-and-outcome-perceivable",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          },
          {
            "id": "no-blocking-task-failure",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          }
        ]
      },
      {
        "id": "RG02",
        "name": "keyboard-focus-and-no-trap",
        "applicable": true,
        "status": "not-assessable",
        "evidenceIds": [],
        "reason": "",
        "criteria": [
          {
            "id": "keyboard-equivalent-operation",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          },
          {
            "id": "visible-focus",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          },
          {
            "id": "logical-focus-order",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          },
          {
            "id": "no-keyboard-trap-and-contained-modal-focus",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          }
        ]
      },
      {
        "id": "RG03",
        "name": "semantics-names-roles-values-and-announcements",
        "applicable": true,
        "status": "not-assessable",
        "evidenceIds": [],
        "reason": "",
        "criteria": [
          {
            "id": "semantic-structure",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          },
          {
            "id": "accessible-names",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          },
          {
            "id": "roles-states-and-values",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          },
          {
            "id": "announcements-errors-and-live-updates",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          }
        ]
      },
      {
        "id": "RG04",
        "name": "visual-AA-contrast-color-reflow-and-resize",
        "applicable": true,
        "status": "not-assessable",
        "evidenceIds": [],
        "reason": "",
        "criteria": [
          {
            "id": "text-contrast",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          },
          {
            "id": "non-text-contrast-and-color-cues",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          },
          {
            "id": "reflow-zoom-orientation-and-text-spacing",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          },
          {
            "id": "text-resize-without-clipping-or-loss",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          }
        ]
      },
      {
        "id": "RG05",
        "name": "input-AA-target-drag-and-gesture-operation",
        "applicable": true,
        "status": "not-assessable",
        "evidenceIds": [],
        "reason": "",
        "criteria": [
          {
            "id": "minimum-target-size-or-exception",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          },
          {
            "id": "target-spacing-and-obstruction",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          },
          {
            "id": "drag-and-complex-gesture-alternative",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          },
          {
            "id": "pointer-touch-and-motion-equivalence",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          }
        ]
      },
      {
        "id": "RG06",
        "name": "error-recovery-and-destructive-safety",
        "applicable": true,
        "status": "not-assessable",
        "evidenceIds": [],
        "reason": "",
        "criteria": [
          {
            "id": "error-identification-and-prevention",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          },
          {
            "id": "recovery-and-input-preservation",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          },
          {
            "id": "destructive-confirmation-or-reversal",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          },
          {
            "id": "cancel-back-retry-and-context-preservation",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          }
        ]
      },
      {
        "id": "RG07",
        "name": "blocking-owner-or-runtime-diagnostics",
        "applicable": true,
        "status": "not-assessable",
        "evidenceIds": [],
        "reason": "",
        "criteria": [
          {
            "id": "owner-diagnostics-pass",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          },
          {
            "id": "runtime-matches-approved-target",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          },
          {
            "id": "no-unresolved-application-blocker",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          },
          {
            "id": "required-validation-evidence-present",
            "applicable": true,
            "status": "not-assessable",
            "evidenceIds": [],
            "reason": ""
          }
        ]
      }
    ],
    "ruleResults": [
      {
        "rule": "R01",
        "name": "Clarity",
        "weight": 7,
        "status": "not-assessable",
        "statusFactor": null,
        "applicableCount": 4,
        "assessedCount": 0,
        "assessmentFraction": 0,
        "confidence": {
          "value": null,
          "label": null
        },
        "assessedWeight": 0,
        "earnedWeight": 0,
        "criteria": [
          {
            "id": "purpose-and-primary-task",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "labels-and-copy",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "icons-and-affordances",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "consequences-and-state-clarity",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          }
        ]
      },
      {
        "rule": "R02",
        "name": "Consistency",
        "weight": 5,
        "status": "not-assessable",
        "statusFactor": null,
        "applicableCount": 4,
        "assessedCount": 0,
        "assessmentFraction": 0,
        "confidence": {
          "value": null,
          "label": null
        },
        "assessedWeight": 0,
        "earnedWeight": 0,
        "criteria": [
          {
            "id": "tokens-and-components",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "terminology",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "navigation-and-placement",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "interaction-and-state-behavior",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          }
        ]
      },
      {
        "rule": "R03",
        "name": "Simplicity",
        "weight": 4,
        "status": "not-assessable",
        "statusFactor": null,
        "applicableCount": 4,
        "assessedCount": 0,
        "assessmentFraction": 0,
        "confidence": {
          "value": null,
          "label": null
        },
        "assessedWeight": 0,
        "earnedWeight": 0,
        "criteria": [
          {
            "id": "necessity-and-redundancy",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "task-step-efficiency",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "progressive-disclosure",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "decorative-competition",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          }
        ]
      },
      {
        "rule": "R04",
        "name": "Visual hierarchy",
        "weight": 7,
        "status": "not-assessable",
        "statusFactor": null,
        "applicableCount": 4,
        "assessedCount": 0,
        "assessmentFraction": 0,
        "confidence": {
          "value": null,
          "label": null
        },
        "assessedWeight": 0,
        "earnedWeight": 0,
        "criteria": [
          {
            "id": "focal-priority",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "heading-and-content-order",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "action-priority",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "visual-semantic-focus-order",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          }
        ]
      },
      {
        "rule": "R05",
        "name": "Scannability",
        "weight": 5,
        "status": "not-assessable",
        "statusFactor": null,
        "applicableCount": 4,
        "assessedCount": 0,
        "assessmentFraction": 0,
        "confidence": {
          "value": null,
          "label": null
        },
        "assessedWeight": 0,
        "earnedWeight": 0,
        "criteria": [
          {
            "id": "chunking-and-headings",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "alignment-and-comparison",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "line-length-and-density",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "key-information-discovery",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          }
        ]
      },
      {
        "rule": "R06",
        "name": "Color contrast",
        "weight": 10,
        "status": "not-assessable",
        "statusFactor": null,
        "applicableCount": 4,
        "assessedCount": 0,
        "assessmentFraction": 0,
        "confidence": {
          "value": null,
          "label": null
        },
        "assessedWeight": 0,
        "earnedWeight": 0,
        "criteria": [
          {
            "id": "normal-and-large-text",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "active-ui-and-graphics",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "focus-and-selection",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "states-overlays-images-gradients",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          }
        ]
      },
      {
        "rule": "R07",
        "name": "Intentional color",
        "weight": 5,
        "status": "not-assessable",
        "statusFactor": null,
        "applicableCount": 4,
        "assessedCount": 0,
        "assessmentFraction": 0,
        "confidence": {
          "value": null,
          "label": null
        },
        "assessedWeight": 0,
        "earnedWeight": 0,
        "criteria": [
          {
            "id": "semantic-role-consistency",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "non-color-cues",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "accent-restraint",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "brand-status-separation",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          }
        ]
      },
      {
        "rule": "R08",
        "name": "Negative space",
        "weight": 4,
        "status": "not-assessable",
        "statusFactor": null,
        "applicableCount": 4,
        "assessedCount": 0,
        "assessmentFraction": 0,
        "confidence": {
          "value": null,
          "label": null
        },
        "assessedWeight": 0,
        "earnedWeight": 0,
        "criteria": [
          {
            "id": "internal-rhythm",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "external-rhythm",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "edge-clearance-and-group-separation",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "density-balance",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          }
        ]
      },
      {
        "rule": "R09",
        "name": "Typography hierarchy",
        "weight": 7,
        "status": "not-assessable",
        "statusFactor": null,
        "applicableCount": 4,
        "assessedCount": 0,
        "assessmentFraction": 0,
        "confidence": {
          "value": null,
          "label": null
        },
        "assessedWeight": 0,
        "earnedWeight": 0,
        "criteria": [
          {
            "id": "roles-and-scale",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "line-height-measure-tracking",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "font-glyph-availability",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "scaling-clipping-semantics",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          }
        ]
      },
      {
        "rule": "R10",
        "name": "Immediate feedback",
        "weight": 5,
        "status": "not-assessable",
        "statusFactor": null,
        "applicableCount": 4,
        "assessedCount": 0,
        "assessmentFraction": 0,
        "confidence": {
          "value": null,
          "label": null
        },
        "assessedWeight": 0,
        "earnedWeight": 0,
        "criteria": [
          {
            "id": "direct-interaction-feedback",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "async-loading-progress",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "outcome-and-empty-feedback",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "focus-hover-disabled-states",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          }
        ]
      },
      {
        "rule": "R11",
        "name": "User control",
        "weight": 5,
        "status": "not-assessable",
        "statusFactor": null,
        "applicableCount": 4,
        "assessedCount": 0,
        "assessmentFraction": 0,
        "confidence": {
          "value": null,
          "label": null
        },
        "assessedWeight": 0,
        "earnedWeight": 0,
        "criteria": [
          {
            "id": "exit-cancel-back",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "undo-retry-reversibility",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "destructive-confirmation",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "input-and-context-preservation",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          }
        ]
      },
      {
        "rule": "R12",
        "name": "Error prevention and recovery",
        "weight": 7,
        "status": "not-assessable",
        "statusFactor": null,
        "applicableCount": 4,
        "assessedCount": 0,
        "assessmentFraction": 0,
        "confidence": {
          "value": null,
          "label": null
        },
        "assessedWeight": 0,
        "earnedWeight": 0,
        "criteria": [
          {
            "id": "prevention-constraints-defaults",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "validation-timing",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "error-identification-association",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "recovery-and-data-preservation",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          }
        ]
      },
      {
        "rule": "R13",
        "name": "Familiar patterns",
        "weight": 4,
        "status": "not-assessable",
        "statusFactor": null,
        "applicableCount": 4,
        "assessedCount": 0,
        "assessmentFraction": 0,
        "confidence": {
          "value": null,
          "label": null
        },
        "assessedWeight": 0,
        "earnedWeight": 0,
        "criteria": [
          {
            "id": "navigation-conventions",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "control-conventions",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "domain-flow-conventions",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "innovation-learnability",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          }
        ]
      },
      {
        "rule": "R14",
        "name": "Choice limitation",
        "weight": 3,
        "status": "not-assessable",
        "statusFactor": null,
        "applicableCount": 4,
        "assessedCount": 0,
        "assessmentFraction": 0,
        "confidence": {
          "value": null,
          "label": null
        },
        "assessedWeight": 0,
        "earnedWeight": 0,
        "criteria": [
          {
            "id": "priority-and-defaults",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "option-grouping",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "progressive-choice-disclosure",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "search-filter-for-large-sets",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          }
        ]
      },
      {
        "rule": "R15",
        "name": "Target sizing",
        "weight": 7,
        "status": "not-assessable",
        "statusFactor": null,
        "applicableCount": 4,
        "assessedCount": 0,
        "assessmentFraction": 0,
        "confidence": {
          "value": null,
          "label": null
        },
        "assessedWeight": 0,
        "earnedWeight": 0,
        "criteria": [
          {
            "id": "interactive-bound-size",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "spacing-and-overlap",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "reach-edge-frequency",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "input-specific-equivalence",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          }
        ]
      },
      {
        "rule": "R16",
        "name": "Proximity and grouping",
        "weight": 5,
        "status": "not-assessable",
        "statusFactor": null,
        "applicableCount": 4,
        "assessedCount": 0,
        "assessmentFraction": 0,
        "confidence": {
          "value": null,
          "label": null
        },
        "assessedWeight": 0,
        "earnedWeight": 0,
        "criteria": [
          {
            "id": "label-control-association",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "help-error-proximity",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "action-container-association",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "group-boundary-and-alignment",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          }
        ]
      },
      {
        "rule": "R17",
        "name": "Accessibility",
        "weight": 10,
        "status": "not-assessable",
        "statusFactor": null,
        "applicableCount": 4,
        "assessedCount": 0,
        "assessmentFraction": 0,
        "confidence": {
          "value": null,
          "label": null
        },
        "assessedWeight": 0,
        "earnedWeight": 0,
        "criteria": [
          {
            "id": "semantics-names-roles-values",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "keyboard-focus-order-and-traps",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "reflow-zoom-scaling-orientation",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          },
          {
            "id": "alternatives-announcements-motion-localization",
            "applicable": true,
            "status": "not-assessable",
            "statusFactor": null,
            "evidenceIds": [],
            "essentialEvidenceIds": [],
            "confidenceFactor": null,
            "reason": "Required evidence was not supplied."
          }
        ]
      }
    ],
    "findings": [],
    "risks": [],
    "passedRules": [],
    "notAssessable": [
      {
        "rule": "R01",
        "criterionId": "purpose-and-primary-task",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R01",
        "criterionId": "labels-and-copy",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R01",
        "criterionId": "icons-and-affordances",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R01",
        "criterionId": "consequences-and-state-clarity",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R02",
        "criterionId": "tokens-and-components",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R02",
        "criterionId": "terminology",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R02",
        "criterionId": "navigation-and-placement",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R02",
        "criterionId": "interaction-and-state-behavior",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R03",
        "criterionId": "necessity-and-redundancy",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R03",
        "criterionId": "task-step-efficiency",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R03",
        "criterionId": "progressive-disclosure",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R03",
        "criterionId": "decorative-competition",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R04",
        "criterionId": "focal-priority",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R04",
        "criterionId": "heading-and-content-order",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R04",
        "criterionId": "action-priority",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R04",
        "criterionId": "visual-semantic-focus-order",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R05",
        "criterionId": "chunking-and-headings",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R05",
        "criterionId": "alignment-and-comparison",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R05",
        "criterionId": "line-length-and-density",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R05",
        "criterionId": "key-information-discovery",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R06",
        "criterionId": "normal-and-large-text",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R06",
        "criterionId": "active-ui-and-graphics",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R06",
        "criterionId": "focus-and-selection",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R06",
        "criterionId": "states-overlays-images-gradients",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R07",
        "criterionId": "semantic-role-consistency",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R07",
        "criterionId": "non-color-cues",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R07",
        "criterionId": "accent-restraint",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R07",
        "criterionId": "brand-status-separation",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R08",
        "criterionId": "internal-rhythm",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R08",
        "criterionId": "external-rhythm",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R08",
        "criterionId": "edge-clearance-and-group-separation",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R08",
        "criterionId": "density-balance",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R09",
        "criterionId": "roles-and-scale",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R09",
        "criterionId": "line-height-measure-tracking",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R09",
        "criterionId": "font-glyph-availability",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R09",
        "criterionId": "scaling-clipping-semantics",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R10",
        "criterionId": "direct-interaction-feedback",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R10",
        "criterionId": "async-loading-progress",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R10",
        "criterionId": "outcome-and-empty-feedback",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R10",
        "criterionId": "focus-hover-disabled-states",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R11",
        "criterionId": "exit-cancel-back",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R11",
        "criterionId": "undo-retry-reversibility",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R11",
        "criterionId": "destructive-confirmation",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R11",
        "criterionId": "input-and-context-preservation",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R12",
        "criterionId": "prevention-constraints-defaults",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R12",
        "criterionId": "validation-timing",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R12",
        "criterionId": "error-identification-association",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R12",
        "criterionId": "recovery-and-data-preservation",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R13",
        "criterionId": "navigation-conventions",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R13",
        "criterionId": "control-conventions",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R13",
        "criterionId": "domain-flow-conventions",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R13",
        "criterionId": "innovation-learnability",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R14",
        "criterionId": "priority-and-defaults",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R14",
        "criterionId": "option-grouping",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R14",
        "criterionId": "progressive-choice-disclosure",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R14",
        "criterionId": "search-filter-for-large-sets",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R15",
        "criterionId": "interactive-bound-size",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R15",
        "criterionId": "spacing-and-overlap",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R15",
        "criterionId": "reach-edge-frequency",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R15",
        "criterionId": "input-specific-equivalence",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R16",
        "criterionId": "label-control-association",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R16",
        "criterionId": "help-error-proximity",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R16",
        "criterionId": "action-container-association",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R16",
        "criterionId": "group-boundary-and-alignment",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R17",
        "criterionId": "semantics-names-roles-values",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R17",
        "criterionId": "keyboard-focus-order-and-traps",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R17",
        "criterionId": "reflow-zoom-scaling-orientation",
        "missingEvidence": "Required evidence was not supplied."
      },
      {
        "rule": "R17",
        "criterionId": "alternatives-announcements-motion-localization",
        "missingEvidence": "Required evidence was not supplied."
      }
    ]
  },
  "openDecisions": [
    "Integrate @ankhorage/zora/flow only after its public release.",
    "Add provider adapters only in the consuming host configuration.",
    "Run browser, Android, and iOS acceptance only after a published application owner supplies the Headless Tabs theme-role resolver required by the materialized seed."
  ]
}
---

# ZORA Designer

## Design direction

Light Ankhorage Studio shell: white and lavender surfaces with violet and plum emphasis, rounded cards, semantic headings, and touch-sized actions.

## Resolved decisions and origins

The existing manifest remains runtime authority. This design pass adds evidence only: no bindings,
routes, approval modes, or Settings capability were designed or changed.

The released owner inspection used `@ankhorage/zora` 36.6.0 and
`@ankhorage/contracts` 31.3.0. The shared shell remains the approved deep-indigo navigation,
pale-lilac working surface, dark navy typography, violet primary action, and soft status-chip
direction. Calendar retains a seven-day desktop week; ordinary product views use labels and dates,
not internal identifiers.


## Color system



## Typography



## Layout, shape, elevation, and motion



## Component and interaction states

Onboarding records completed, current, disabled, saved, and skip states. The composer records
draft-saved feedback and the Save draft/Schedule post action hierarchy. Desktop approvals records
the selected request, pending feedback, and the existing Reject/Approve pair. Mobile More now has
an explicit Back to Calendar return action above its existing destinations.

Audit is an honest readiness record: it explains the existing host workflow, absent external
provider connection, bounded analytics, and unavailable advanced automation. Automation remains a
disabled future-flow boundary; neither screen proposes new product capability.


## Screen specifications

New separate screen evidence:

- `social-media-manager-onboarding-desktop-reference.png` — desktop setup progress and saved-state feedback.
- `social-media-manager-onboarding-mobile-reference.png` — compact setup progress and touch-sized actions.
- `social-media-manager-approvals-desktop-reference.png` — existing approval inbox and selected-detail workflow.
- `social-media-manager-composer-mobile-reference.png` — compact post editor with draft feedback.
- `social-media-manager-audit-desktop-reference.png` — existing integration-readiness purpose.
- `social-media-manager-audit-mobile-reference.png` — compact integration-readiness purpose.
- `social-media-manager-automation-desktop-reference.png` — desktop unavailable-state boundary.
- `social-media-manager-automation-mobile-reference.png` — compact unavailable-state boundary.
- `social-media-manager-more-mobile-return-reference.png` — More destinations with a clear Calendar return.

Existing Calendar references already show the complete Monday-through-Sunday desktop week without
horizontal scrolling. Existing Content Hub, desktop editor, Assets, Channels, and Analytics
references remain part of the same shared shell. The desktop editor includes the Content Hub and
Composer split view; the compact editor is separately represented. More is compact-only under the
released responsive navigator, so its desktop sidebar destinations remain represented by the shared
desktop shell rather than a duplicate More route.


## Accessibility and validation

All primary controls use labelled semantic owner components; actual screen-reader, generated-web, Android, and iOS execution remains unassessed until a generated consumer app is available.

## Audit summary



## Findings and remediation



## Risks needing verification

Publishing and analytics must be verified against real host adapters; this template does not fabricate those results.

Static evidence cannot prove focus order, reflow, owner rendering, loading behavior, or runtime
navigation. The following owner capability gaps remain explicit: released `MasterDetail` does not
support breakpoint-specific child visibility, so its compact return affordance cannot be hidden on
desktop; released bindings cannot dynamically resolve authenticated thumbnails for each
`MediaExplorer` item; and the released public ZORA FlowCanvas capability is not available for the
existing Automation boundary.

## Not assessable



## Open decisions



## User notes

Ordinary users create, review, approve, and schedule without opening a graph.
