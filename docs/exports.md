# Public API

## AnkhAuthoringDraftContext

Kind: `type`
Module: `src/types/ankh-authoring-inputs.ts`
Source: `src/types/ankh-authoring-inputs.ts:28:1`

Host-owned draft state edited before an operation request is submitted.

The host capability receives ZORA's Structure mutations together with `draftPath`, `nodeId`,
`screenId` and the edited identity, applies them with `applyAnkhAuthoringDraftMutation`, stores
the returned value at `draftPath`, and supplies the drafts again. Templates never stores a draft.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| capability | property | ``${string}.${string}`` | yes |  |
| eventBindings | property | `Readonly<Record<string, EventBinding>>` | no |  |
| propBindings | property | `Readonly<Record<string, PropBinding>>` | no |  |
| properties | property | `Readonly<Record<string, unknown>>` | no |  |
| statePath | property | `readonly string[]` | yes | Runtime state path exposing `properties`, `propBindings` and `eventBindings` drafts. |

## AnkhAuthoringDraftMutationRequest

Kind: `unknown`
Module: `src/types/ankh-authoring-inputs.ts`
Source: `src/types/ankh-authoring-inputs.ts:64:1`

Resolved input of one draft event: the flat Structure mutation whose `path` is relative to the
drafted value, and the canonical identity of that value. Exactly the name matching the draft
section is read; host-supplied context fields arrive beside these and stay host-owned.

## AnkhAuthoringInputContext

Kind: `type`
Module: `src/types/ankh-authoring-inputs.ts`
Source: `src/types/ankh-authoring-inputs.ts:38:1`

Canonical target and host inputs required to compose property and binding controls for `uiNode`.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| bindingCapabilities | property | `{ readonly apis: ApiDefinitionRegistry; readonly capabilities: readonly Capability[]; }` | no | Owner catalogs from which Runtime binding metadata derives selectable event targets. |
| draft | property | `AnkhAuthoringDraftContext` | no |  |
| screenId | property | `string` | yes |  |
| stateSources | property | `readonly AnkhAuthoringStateSource[]` | no | State paths the host can actually be read from; no state read is offered without them. |

## AnkhAuthoringMediaDraft

Kind: `type`
Module: `src/types/ankh-authoring-inputs.ts`
Source: `src/types/ankh-authoring-inputs.ts:100:1`

Values of one URL media registration before it is submitted.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| kind | property | `"image" \| "audio" \| "video" \| "font" \| "file"` | yes |  |
| name | property | `string` | yes |  |
| url | property | `string` | yes |  |

## AnkhAuthoringMediaDraftContext

Kind: `type`
Module: `src/types/ankh-authoring-inputs.ts`
Source: `src/types/ankh-authoring-inputs.ts:92:1`

Host-owned URL registration draft. The host capability receives ZORA's Structure mutations with
`draftPath`, applies them with `applyAnkhMediaDraftMutation`, and supplies the value again.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| capability | property | ``${string}.${string}`` | yes |  |
| statePath | property | `readonly string[]` | yes | Runtime state path exposing `value`. |
| value | property | `AnkhAuthoringMediaDraft` | yes |  |

## AnkhAuthoringScreenDraftContext

Kind: `type`
Module: `src/types/ankh-authoring-inputs.ts`
Source: `src/types/ankh-authoring-inputs.ts:121:1`

Host-owned blank screen draft. The host capability receives ZORA's Structure mutations with
`draftPath`, applies them with `applyAnkhScreenDraftMutation`, and supplies the value again.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| capability | property | ``${string}.${string}`` | yes |  |
| statePath | property | `readonly string[]` | yes | Runtime state path exposing `value`. |
| value | property | `CreateBlankScreenInput` | yes |  |

## AnkhAuthoringScreenMutationRequest

Kind: `unknown`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:69:1`

Resolved input of one screen-detail projection event: the flat Structure mutation whose `path` is
relative to the projected descriptor, the immutable screen identity, and the ScreenSpec path of that
descriptor. Host-supplied context fields arrive beside these and stay host-owned.

## AnkhAuthoringStateSource

Kind: `type`
Module: `src/types/ankh-authoring-inputs.ts`
Source: `src/types/ankh-authoring-inputs.ts:51:1`

One readable host state path and the label it is chosen by.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| label | property | `string` | yes |  |
| path | property | `string` | yes |  |

## AnkhAuthoringThemeMutationRequest

Kind: `unknown`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:29:1`

Resolved input of one Theme projection event: the flat Structure mutation whose `path` is relative
to the projected descriptor, the canonical theme identity, and the ThemeConfig path of that
descriptor. Host-supplied context fields arrive beside these and stay host-owned.

## AnkhComponentPicker

Kind: `unknown`
Module: `src/types/component-picker.ts`
Source: `src/types/component-picker.ts:27:1`

## AnkhComponentPickerPlacement

Kind: `type`
Module: `src/types/component-picker.ts`
Source: `src/types/component-picker.ts:5:1`

Owner-supplied identity and destination of the node a picker selection inserts.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| index | property | `number` | yes |  |
| nodeId | property | `string` | yes |  |
| parentId | property | `string` | yes |  |
| screenId | property | `string` | yes |  |
| slot | property | `string` | no |  |

## AnkhComponentPickerRequest

Kind: `type`
Module: `src/types/component-picker.ts`
Source: `src/types/component-picker.ts:14:1`

One host capability and the request context it requires beside the composed input.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| capability | property | ``${string}.${string}`` | yes |  |
| input | property | `Readonly<Record<string, import("/home/runner/work/templates/templates/node_modules/@ankhorage/contracts/dist/bindings").BindingExpression>>` | no |  |

## AnkhLayerTree

Kind: `unknown`
Module: `src/types/layer-tree.ts`
Source: `src/types/layer-tree.ts:39:1`

## AnkhLayerTreeOperation

Kind: `unknown`
Module: `src/types/layer-tree.ts`
Source: `src/types/layer-tree.ts:32:1`

## AnkhLayerTreeRequest

Kind: `type`
Module: `src/types/layer-tree.ts`
Source: `src/types/layer-tree.ts:10:1`

One host capability and the request context it requires beside the composed input.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| capability | property | ``${string}.${string}`` | yes |  |
| input | property | `Readonly<Record<string, import("/home/runner/work/templates/templates/node_modules/@ankhorage/contracts/dist/bindings").BindingExpression>>` | no |  |

## APP_CATEGORIES

Kind: `value`
Module: `node_modules/@ankhorage/contracts/dist/types.d.ts`
Source: `node_modules/@ankhorage/contracts/dist/types.d.ts:136:22`

## AppCategory

Kind: `unknown`
Module: `node_modules/@ankhorage/contracts/dist/types.d.ts`
Source: `node_modules/@ankhorage/contracts/dist/types.d.ts:137:1`

## appendBindingEvent

Kind: `function`
Module: `src/authoring/appendBindingEvent.ts`
Source: `src/authoring/appendBindingEvent.ts:12:1`

Immutably append an event binding without replacing independently authored actions for that event.

### Signatures

- `(registry: ComponentDataBindingRegistry, node: UiNode, eventName: string, binding: EventBinding) => ComponentDataBindingRegistry`
  - binding: `EventBinding`
  - eventName: `string`
  - node: `UiNode`
  - registry: `ComponentDataBindingRegistry`
  - returns: `ComponentDataBindingRegistry`

## applyAnkhAuthoringDraftMutation

Kind: `function`
Module: `src/authoring/applyAnkhAuthoringDraftMutation.ts`
Source: `src/authoring/applyAnkhAuthoringDraftMutation.ts:20:1`

Apply one ZORA-emitted draft mutation with the descriptor its control was projected from. The host
keeps the draft: nothing is stored here, and manifest submission stays with the operation requests.

### Signatures

- `(input: ApplyAnkhAuthoringDraftMutationInput) => ApplyAnkhAuthoringDraftMutationResult`
  - input: `ApplyAnkhAuthoringDraftMutationInput`
  - returns: `ApplyAnkhAuthoringDraftMutationResult`

## ApplyAnkhAuthoringDraftMutationInput

Kind: `type`
Module: `src/types/ankh-authoring-inputs.ts`
Source: `src/types/ankh-authoring-inputs.ts:74:1`

One emitted draft mutation with the same owner values the controls were composed from.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| authoringInputs | property | `AnkhAuthoringInputContext` | yes |  |
| componentDataBindingRegistry | property | `ComponentDataBindingRegistry` | yes |  |
| request | property | `AnkhAuthoringDraftMutationRequest` | yes |  |
| theme | property | `ThemeConfig` | no | Theme the controls were composed with; without it no swatch reference can be resolved. |
| uiNode | property | `UiNode` | yes |  |

## ApplyAnkhAuthoringDraftMutationResult

Kind: `unknown`
Module: `src/types/ankh-authoring-inputs.ts`
Source: `src/types/ankh-authoring-inputs.ts:84:1`

The next value for the host to store at the request's `draftPath`, or why nothing changed.

## applyAnkhMediaDraftMutation

Kind: `function`
Module: `src/authoring/applyAnkhMediaDraftMutation.ts`
Source: `src/authoring/applyAnkhMediaDraftMutation.ts:13:1`

Apply one ZORA-emitted mutation to the URL registration draft. The host keeps the draft: nothing is
stored here and the manifest does not change.

### Signatures

- `(input: ApplyAnkhMediaDraftMutationInput) => ApplyAnkhMediaDraftMutationResult`
  - input: `ApplyAnkhMediaDraftMutationInput`
  - returns: `ApplyAnkhMediaDraftMutationResult`

## ApplyAnkhMediaDraftMutationInput

Kind: `type`
Module: `src/types/ankh-authoring-inputs.ts`
Source: `src/types/ankh-authoring-inputs.ts:107:1`

One emitted media draft mutation with the draft its controls were composed from.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| draft | property | `AnkhAuthoringMediaDraftContext` | yes |  |
| request | property | `StructureMutation & { readonly draftPath: readonly string[]; }` | yes |  |

## ApplyAnkhMediaDraftMutationResult

Kind: `unknown`
Module: `src/types/ankh-authoring-inputs.ts`
Source: `src/types/ankh-authoring-inputs.ts:113:1`

The next media draft for the host to store, or why nothing changed.

## applyAnkhScreenDraftMutation

Kind: `function`
Module: `src/authoring/applyAnkhScreenDraftMutation.ts`
Source: `src/authoring/applyAnkhScreenDraftMutation.ts:13:1`

Apply one ZORA-emitted mutation to the blank screen draft. The host keeps the draft: nothing is
stored here and the manifest does not change until the host applies `createScreen`.

### Signatures

- `(input: ApplyAnkhScreenDraftMutationInput) => ApplyAnkhScreenDraftMutationResult`
  - input: `ApplyAnkhScreenDraftMutationInput`
  - returns: `ApplyAnkhScreenDraftMutationResult`

## ApplyAnkhScreenDraftMutationInput

Kind: `type`
Module: `src/types/ankh-authoring-inputs.ts`
Source: `src/types/ankh-authoring-inputs.ts:129:1`

One emitted screen draft mutation with the draft its controls were composed from.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| draft | property | `AnkhAuthoringScreenDraftContext` | yes |  |
| request | property | `StructureMutation & { readonly draftPath: readonly string[]; }` | yes |  |

## ApplyAnkhScreenDraftMutationResult

Kind: `unknown`
Module: `src/types/ankh-authoring-inputs.ts`
Source: `src/types/ankh-authoring-inputs.ts:135:1`

The next screen draft for the host to store, or why nothing changed.

## applyManifestMasterDetailMutation

Kind: `function`
Module: `src/authoring/applyManifestMasterDetailMutation.ts`
Source: `src/authoring/applyManifestMasterDetailMutation.ts:23:1`

Apply one ZORA-emitted mutation to the master-detail relationship of a manifest Stack. Routes,
screens and every other navigator member stay as they are.

### Signatures

- `(manifest: AppManifest, input: ApplyManifestMasterDetailMutationInput) => ApplyManifestMasterDetailMutationResult`
  - input: `ApplyManifestMasterDetailMutationInput`
  - manifest: `AppManifest`
  - returns: `ApplyManifestMasterDetailMutationResult`

## ApplyManifestMasterDetailMutationInput

Kind: `type`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:218:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| mutation | property | `StructureMutation` | yes |  |
| navigatorPath | property | `readonly string[]` | yes |  |

## ApplyManifestMasterDetailMutationResult

Kind: `unknown`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:233:1`

## applyManifestScreenMutation

Kind: `function`
Module: `src/authoring/applyManifestScreenMutation.ts`
Source: `src/authoring/applyManifestScreenMutation.ts:30:1`

Apply one screen-detail Structure mutation to a single screen without changing its identity or UI tree.

### Signatures

- `(manifest: AppManifest, input: ApplyManifestScreenMutationInput) => ApplyManifestScreenMutationResult`
  - input: `ApplyManifestScreenMutationInput`
  - manifest: `AppManifest`
  - returns: `ApplyManifestScreenMutationResult`

## ApplyManifestScreenMutationInput

Kind: `type`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:59:1`

Resolved Structure mutation for one manifest screen, with its path relative to ScreenSpec.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| mutation | property | `StructureMutation` | yes |  |
| screenId | property | `string` | yes |  |

## ApplyManifestScreenMutationResult

Kind: `unknown`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:74:1`

## applyManifestThemeMutation

Kind: `function`
Module: `src/authoring/applyManifestThemeMutation.ts`
Source: `src/authoring/applyManifestThemeMutation.ts:29:1`

Apply one ZORA-emitted Structure mutation to a single manifest theme without changing registry identity.

### Signatures

- `(manifest: AppManifest, input: ApplyManifestThemeMutationInput) => ApplyManifestThemeMutationResult`
  - input: `ApplyManifestThemeMutationInput`
  - manifest: `AppManifest`
  - returns: `ApplyManifestThemeMutationResult`

## ApplyManifestThemeMutationInput

Kind: `type`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:19:1`

Resolved Structure mutation payload emitted by ZORA for one manifest ThemeConfig projection.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| mutation | property | `StructureMutation` | yes |  |
| themeId | property | `string` | yes |  |

## ApplyManifestThemeMutationResult

Kind: `unknown`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:34:1`

## assertTemplateManifestReady

Kind: `function`
Module: `src/authoring/compose-category-manifest.ts`
Source: `src/authoring/compose-category-manifest.ts:284:1`

Fail catalog registration or release finalization while any blocker remains.

### Signatures

- `(composition: CategoryAppManifestComposition) => AppManifest`
  - composition: `CategoryAppManifestComposition`
  - returns: `AppManifest`

## CAPABILITIES

Kind: `value`
Module: `src/capabilities/index.ts`
Source: `src/capabilities/index.ts:3:14`

## CATEGORY_PRESET_RECONCILIATION

Kind: `value`
Module: `src/presets/category-presets.ts`
Source: `src/presets/category-presets.ts:110:14`

## CATEGORY_PRESETS

Kind: `value`
Module: `src/presets/category-presets.ts`
Source: `src/presets/category-presets.ts:113:14`

## CategoryAppManifestComposition

Kind: `type`
Module: `src/authoring/compose-category-manifest.ts`
Source: `src/authoring/compose-category-manifest.ts:56:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| authoringState | property | `TemplateAuthoringState` | yes |  |
| diagnostics | property | `readonly TemplateCompositionDiagnostic[]` | yes |  |
| manifest | property | `AppManifest` | yes |  |
| status | property | `TemplateCompositionStatus` | yes |  |

## CategoryDesignDiagnostic

Kind: `type`
Module: `src/presets/category-design.ts`
Source: `src/presets/category-design.ts:22:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| code | property | `CategoryDesignDiagnosticCode` | yes |  |
| message | property | `string` | yes |  |
| path | property | `string` | yes |  |
| severity | property | `"error" \| "warning"` | yes |  |

## CategoryDesignDiagnosticCode

Kind: `unknown`
Module: `src/presets/category-design.ts`
Source: `src/presets/category-design.ts:19:1`

## CategoryDesignOverrides

Kind: `type`
Module: `src/presets/category-design.ts`
Source: `src/presets/category-design.ts:29:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| dark | property | `Partial<import("/home/runner/work/templates/templates/node_modules/@ankhorage/contracts/dist/types").ThemeModeConfig>` | no |  |
| density | property | `"compact" \| "comfortable" \| "spacious"` | no |  |
| harmony | property | `"monochromatic" \| "analogous" \| "complementary" \| "splitComplementary" \| "triadic" \| "tetradic" \| "square"` | no |  |
| light | property | `Partial<import("/home/runner/work/templates/templates/node_modules/@ankhorage/contracts/dist/types").ThemeModeConfig>` | no |  |
| primaryColor | property | `string` | no |  |
| recipes | property | `import("/home/runner/work/templates/templates/node_modules/@ankhorage/contracts/dist/theme").ThemeRecipeOverrides \| undefined` | no |  |
| shape | property | `"sharp" \| "neutral" \| "soft"` | no |  |
| themeId | property | `string` | no |  |
| themeName | property | `string` | no |  |
| tokens | property | `import("/home/runner/work/templates/templates/node_modules/@ankhorage/contracts/dist/theme").ThemeGlobalTokenOverrides \| undefined` | no |  |
| tonePairs | property | `Partial<Record<ThemeMode, string>>` | no |  |

## CategoryPreset

Kind: `type`
Module: `src/design/category-types.ts`
Source: `src/design/category-types.ts:10:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| bodyFontCandidates | property | `readonly [string, ...string[]]` | yes |  |
| category | property | `"books_reading" \| "business_productivity" \| "developer_tools" \| "education_learning" \| "entertainment_media" \| "finance_money" \| "food_drink" \| "games" \| "graphics_design" \| "health_fitness" \| "kids_family" \| "lifestyle" \| "medical" \| "music_audio" \| "navigation_travel" \| "news_magazines" \| "photo_video" \| "reference" \| "shopping_commerce" \| "social_community" \| "sports" \| "utilities_tools" \| "weather"` | yes |  |
| defaultName | property | `string` | yes |  |
| defaultSlug | property | `string` | yes |  |
| density | property | `"compact" \| "comfortable" \| "spacious"` | yes |  |
| designIntent | property | `string` | yes |  |
| focusAreas | property | `readonly [string, string, string]` | yes |  |
| headingFontCandidates | property | `readonly string[]` | yes |  |
| headingStrategy | property | `"auto-pair" \| "same"` | yes |  |
| label | property | `string` | yes |  |
| recommendedHarmonies | property | `readonly ["monochromatic" \| "analogous" \| "complementary" \| "splitComplementary" \| "triadic" \| "tetradic" \| "square", ...("monochromatic" \| "analogous" \| "complementary" \| "splitComplementary" \| "triadic" \| "tetradic" \| "square")[]]` | yes |  |
| recommendedPrimaryColors | property | `readonly [string, ...string[]]` | yes |  |
| shape | property | `"sharp" \| "neutral" \| "soft"` | yes |  |
| specialistFontCandidates | property | `readonly { readonly family: string; readonly usage: string; }[]` | yes |  |
| summary | property | `string` | yes |  |
| tonePairs | property | `Readonly<Record<"dark" \| "light", "jewel-on-pastel" \| "jewel-on-ice" \| "jewel-on-neutral-light" \| "jewel-on-muted-light" \| "jewel-on-earthy-light" \| "jewel-on-neutral-dark" \| "jewel-on-jewel-dark" \| "pastel-on-pastel" \| "pastel-on-ice" \| "pastel-on-neutral-light" \| "pastel-on-muted-light" \| "pastel-on-earthy-light" \| "pastel-on-neutral-dark" \| "pastel-on-jewel-dark" \| "earthy-on-pastel" \| "earthy-on-ice" \| "earthy-on-neutral-light" \| "earthy-on-muted-light" \| "earthy-on-earthy-light" \| "earthy-on-neutral-dark" \| "earthy-on-jewel-dark" \| "muted-on-pastel" \| "muted-on-ice" \| "muted-on-neutral-light" \| "muted-on-muted-light" \| "muted-on-earthy-light" \| "muted-on-neutral-dark" \| "muted-on-jewel-dark" \| "vivid-on-pastel" \| "vivid-on-ice" \| "vivid-on-neutral-light" \| "vivid-on-muted-light" \| "vivid-on-earthy-light" \| "vivid-on-neutral-dark" \| "vivid-on-jewel-dark" \| "bright-on-pastel" \| "bright-on-ice" \| "bright-on-neutral-light" \| "bright-on-muted-light" \| "bright-on-earthy-light" \| "bright-on-neutral-dark" \| "bright-on-jewel-dark" \| "fluorescent-on-pastel" \| "fluorescent-on-ice" \| "fluorescent-on-neutral-light" \| "fluorescent-on-muted-light" \| "fluorescent-on-earthy-light" \| "fluorescent-on-neutral-dark" \| "fluorescent-on-jewel-dark" \| "neon-on-pastel" \| "neon-on-ice" \| "neon-on-neutral-light" \| "neon-on-muted-light" \| "neon-on-earthy-light" \| "neon-on-neutral-dark" \| "neon-on-jewel-dark" \| "ice-on-pastel" \| "ice-on-ice" \| "ice-on-neutral-light" \| "ice-on-muted-light" \| "ice-on-earthy-light" \| "ice-on-neutral-dark" \| "ice-on-jewel-dark" \| "metallic-on-pastel" \| "metallic-on-ice" \| "metallic-on-neutral-light" \| "metallic-on-muted-light" \| "metallic-on-earthy-light" \| "metallic-on-neutral-dark" \| "metallic-on-jewel-dark">>` | yes |  |

## CategoryPresetFieldReconciliation

Kind: `type`
Module: `src/design/category-types.ts`
Source: `src/design/category-types.ts:71:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| decision | property | `CategoryPresetReconciliationDecision` | yes |  |
| field | property | `string` | yes |  |
| reason | property | `string` | yes |  |

## CategoryPresetReconciliationDecision

Kind: `unknown`
Module: `src/design/category-types.ts`
Source: `src/design/category-types.ts:68:1`

## CategoryPresetReconciliationReport

Kind: `type`
Module: `src/design/category-types.ts`
Source: `src/design/category-types.ts:77:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| category | property | `"books_reading" \| "business_productivity" \| "developer_tools" \| "education_learning" \| "entertainment_media" \| "finance_money" \| "food_drink" \| "games" \| "graphics_design" \| "health_fitness" \| "kids_family" \| "lifestyle" \| "medical" \| "music_audio" \| "navigation_travel" \| "news_magazines" \| "photo_video" \| "reference" \| "shopping_commerce" \| "social_community" \| "sports" \| "utilities_tools" \| "weather"` | yes |  |
| fields | property | `readonly CategoryPresetFieldReconciliation[]` | yes |  |
| source | property | `CategoryPresetReconciliationSource` | yes |  |

## collectMediaAssetUsages

Kind: `function`
Module: `src/authoring/collectMediaAssetUsages.ts`
Source: `src/authoring/collectMediaAssetUsages.ts:9:1`

Collect every media reference to one asset: node properties (including repeat empty states), data bindings (prop and event), the splash screen, and the navigator tree (branding logos and route icons).

### Signatures

- `(manifest: AppManifest, mediaId: string) => readonly MediaAssetUsage[]`
  - manifest: `AppManifest`
  - mediaId: `string`
  - returns: `readonly MediaAssetUsage[]`

## compareBgiBioassayMeasurements

Kind: `function`
Module: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/compareBgiBioassayMeasurements.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/compareBgiBioassayMeasurements.ts:13:1`

Compare paired BGI influent and effluent bioassays only on an identical documented basis.
The result is an effect difference, never a pollutant-removal or treatment-efficacy prediction.

### Signatures

- `(influent: UwmBgiBioassayMeasurement, effluent: UwmBgiBioassayMeasurement) => UwmBgiBioassayComparison | undefined`
  - effluent: `UwmBgiBioassayMeasurement`
  - influent: `UwmBgiBioassayMeasurement`
  - returns: `UwmBgiBioassayComparison | undefined`

## compareBioassayEffectEstimates

Kind: `function`
Module: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/compareBioassayEffectEstimates.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/compareBioassayEffectEstimates.ts:13:1`

Return model candidates comparable to one accepted quantified bioassay without changing either
the measured or modelled record.

### Signatures

- `(measurement: UwmBioassayMeasurement, estimates: readonly UwmEffectModelEstimate[]) => readonly UwmBioassayEffectComparison[]`
  - estimates: `readonly UwmEffectModelEstimate[]`
  - measurement: `UwmBioassayMeasurement`
  - returns: `readonly UwmBioassayEffectComparison[]`

## compileCategoryDesign

Kind: `function`
Module: `src/presets/category-design.ts`
Source: `src/presets/category-design.ts:207:1`

Resolve and compile a category theme through the released ZORA owner pipeline.

### Signatures

- `(category: "books_reading" | "business_productivity" | "developer_tools" | "education_learning" | "entertainment_media" | "finance_money" | "food_drink" | "games" | "graphics_design" | "health_fitness" | "kids_family" | "lifestyle" | "medical" | "music_audio" | "navigation_travel" | "news_magazines" | "photo_video" | "reference" | "shopping_commerce" | "social_community" | "sports" | "utilities_tools" | "weather", overrides?: CategoryDesignOverrides) => CompiledCategoryDesign`
  - category: `"books_reading" | "business_productivity" | "developer_tools" | "education_learning" | "entertainment_media" | "finance_money" | "food_drink" | "games" | "graphics_design" | "health_fitness" | "kids_family" | "lifestyle" | "medical" | "music_audio" | "navigation_travel" | "news_magazines" | "photo_video" | "reference" | "shopping_commerce" | "social_community" | "sports" | "utilities_tools" | "weather"`
  - overrides: `CategoryDesignOverrides` (optional)
  - returns: `CompiledCategoryDesign`

## CompiledCategoryDesign

Kind: `type`
Module: `src/presets/category-design.ts`
Source: `src/presets/category-design.ts:55:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| category | property | `"books_reading" \| "business_productivity" \| "developer_tools" \| "education_learning" \| "entertainment_media" \| "finance_money" \| "food_drink" \| "games" \| "graphics_design" \| "health_fitness" \| "kids_family" \| "lifestyle" \| "medical" \| "music_audio" \| "navigation_travel" \| "news_magazines" \| "photo_video" \| "reference" \| "shopping_commerce" \| "social_community" \| "sports" \| "utilities_tools" \| "weather"` | yes |  |
| computedTheme | property | `ZoraComputedTheme` | yes |  |
| density | property | `"compact" \| "comfortable" \| "spacious"` | yes |  |
| diagnostics | property | `readonly CategoryDesignDiagnostic[]` | yes |  |
| harmony | property | `"monochromatic" \| "analogous" \| "complementary" \| "splitComplementary" \| "triadic" \| "tetradic" \| "square"` | yes |  |
| preset | property | `import("/home/runner/work/templates/templates/src/index").CategoryPreset` | yes |  |
| primaryColor | property | `string` | yes |  |
| shape | property | `"sharp" \| "neutral" \| "soft"` | yes |  |
| themeConfig | property | `ThemeConfig` | yes |  |
| tonePairs | property | `Readonly<Record<ThemeMode, TonePairDefinition \| null>>` | yes |  |

## ComponentPickerCatalogEntry

Kind: `type`
Module: `src/types/component-authoring.ts`
Source: `src/types/component-authoring.ts:8:1`

One authorable component as presented by a component picker. Category and icon are declared here so
that the published declarations do not load ZORA metadata declarations; typecheck keeps them in
step with the published metadata.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| category | property | `"component" \| "foundation" \| "layout" \| "pattern"` | yes |  |
| description | property | `string` | no |  |
| icon | property | `{ readonly name: string; readonly provider?: string; }` | no |  |
| label | property | `string` | yes |  |
| type | property | `string` | yes |  |

## ComponentRecipeDescriptor

Kind: `type`
Module: `src/types/component-recipe-authoring.ts`
Source: `src/types/component-recipe-authoring.ts:5:1`

One component recipe derived from the metadata its UI owner publishes.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| description | property | `string` | no |  |
| presentation | property | `Readonly<Record<string, import("/home/runner/work/templates/templates/node_modules/@ankhorage/zora/dist/types/structure-projection").StructurePresentationHint>>` | yes | Owner labels, descriptions and defaults for the projected fields. |
| readOnlyFields | property | `readonly string[]` | yes | Token fields without selectable references: unsupported, no theme, or an uncompilable theme. |
| recipeName | property | `string` | yes |  |
| structure | property | `StructureObjectDescriptor` | yes | Optional persisted fields of `ThemeConfig.recipes.components[recipeName]`. |
| tokenDiagnostic | property | `string` | no | Owner error that left the token fields without references, when the theme does not compile. |

## composeCategoryAppManifest

Kind: `function`
Module: `src/authoring/compose-category-manifest.ts`
Source: `src/authoring/compose-category-manifest.ts:245:1`

Compose canonical manifest inputs with a category/theme shell and explicit diagnostics.

### Signatures

- `(input: ComposeCategoryAppManifestInput) => CategoryAppManifestComposition`
  - input: `ComposeCategoryAppManifestInput`
  - returns: `CategoryAppManifestComposition`

## ComposeCategoryAppManifestInput

Kind: `type`
Module: `src/authoring/compose-category-manifest.ts`
Source: `src/authoring/compose-category-manifest.ts:42:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| authoringState | property | `TemplateAuthoringState` | no |  |
| category | property | `"books_reading" \| "business_productivity" \| "developer_tools" \| "education_learning" \| "entertainment_media" \| "finance_money" \| "food_drink" \| "games" \| "graphics_design" \| "health_fitness" \| "kids_family" \| "lifestyle" \| "medical" \| "music_audio" \| "navigation_travel" \| "news_magazines" \| "photo_video" \| "reference" \| "shopping_commerce" \| "social_community" \| "sports" \| "utilities_tools" \| "weather"` | yes |  |
| dataBindings | property | `ComponentDataBindingRegistry` | no |  |
| dataSources | property | `DataSourceRegistry` | no |  |
| modules | property | `import("/home/runner/work/templates/templates/node_modules/@ankhorage/contracts/dist/infra").InfraModuleRegistry` | no |  |
| name | property | `string` | no |  |
| navigator | property | `AppNavigatorManifest` | yes |  |
| screens | property | `Readonly<Record<string, ScreenSpec>>` | yes |  |
| slug | property | `string` | no |  |
| theme | property | `CategoryDesignOverrides` | no |  |
| version | property | `string` | no |  |

## createAnkhComponentPicker

Kind: `function`
Module: `src/authoring/createAnkhComponentPicker.ts`
Source: `src/authoring/createAnkhComponentPicker.ts:23:1`

Compose the searchable component picker as manifest nodes and bindings. Selecting a component
submits one `InsertManifestUiNodeInput` through the host's capability; the capability owner
validates the placement. The host owns the search query and recomposes the picker when it changes.
Without mutation authority or a placement, the picker only states why it is unavailable.

### Signatures

- `(input: CreateAnkhComponentPickerInput) => AnkhComponentPicker`
  - input: `CreateAnkhComponentPickerInput`
  - returns: `AnkhComponentPicker`

## CreateAnkhComponentPickerInput

Kind: `type`
Module: `src/types/component-picker.ts`
Source: `src/types/component-picker.ts:19:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| mutation | property | `AnkhComponentPickerRequest` | no | Authority that applies `InsertManifestUiNodeInput`. |
| placement | property | `AnkhComponentPickerPlacement` | no |  |
| search | property | `AnkhComponentPickerRequest & { readonly value: string; }` | yes | Current query and the host capability that receives its next `value`. |

## createAnkhLayerTree

Kind: `function`
Module: `src/features/layer-tree/domain/createAnkhLayerTree.ts`
Source: `src/features/layer-tree/domain/createAnkhLayerTree.ts:39:1`

Compose the layer tree of one screen as manifest nodes and bindings. ZORA's `TreeView` shows every
child branch under its canonical node identity, and the host owns selection and expansion. Move and
remove controls submit the published mutation inputs for the single selected node, and are offered
only when the host supplies the authority and the mutation accepts them.

### Signatures

- `(input: CreateAnkhLayerTreeInput) => AnkhLayerTree`
  - input: `CreateAnkhLayerTreeInput`
  - returns: `AnkhLayerTree`

## CreateAnkhLayerTreeInput

Kind: `type`
Module: `src/types/layer-tree.ts`
Source: `src/types/layer-tree.ts:15:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| expandedIds | property | `readonly string[]` | yes | Host-owned expansion, addressed by canonical node identity. |
| expansion | property | `AnkhLayerTreeRequest` | yes | Receives the next `expandedIds`. |
| manifest | property | `AppManifest` | yes |  |
| move | property | `AnkhLayerTreeRequest` | no | Authority that applies `MoveManifestUiNodeInput`. |
| remove | property | `AnkhLayerTreeRequest` | no | Authority that applies `RemoveManifestUiNodeInput`. |
| screenId | property | `string` | yes |  |
| selectedIds | property | `readonly string[]` | yes | Host-owned selection, addressed by canonical node identity. |
| selection | property | `AnkhLayerTreeRequest` | yes | Receives the next `selectedIds`. |

## CreateBlankScreenInput

Kind: `type`
Module: `src/types/component-authoring.ts`
Source: `src/types/component-authoring.ts:27:1`

Explicit identities and display name of one blank screen.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| id | property | `string` | yes |  |
| name | property | `string` | yes |  |
| rootNodeId | property | `string` | yes |  |

## createBlankScreenSpec

Kind: `function`
Module: `src/features/screen-management/domain/createBlankScreenSpec.ts`
Source: `src/features/screen-management/domain/createBlankScreenSpec.ts:9:1`

Construct an unattached ScreenSpec whose root is the published Screen blueprint.

### Signatures

- `(input: CreateBlankScreenInput) => CreateBlankScreenSpecResult`
  - input: `CreateBlankScreenInput`
  - returns: `CreateBlankScreenSpecResult`

## CreateBlankScreenSpecResult

Kind: `unknown`
Module: `src/types/component-authoring.ts`
Source: `src/types/component-authoring.ts:33:1`

## createComponentNode

Kind: `function`
Module: `src/features/component-authoring/domain/createComponentNode.ts`
Source: `src/features/component-authoring/domain/createComponentNode.ts:14:1`

Construct one unattached UiNode from a published component blueprint. The caller owns the node
identity and where the node is placed; blueprint defaults are copied, never shared.

### Signatures

- `(input: CreateComponentNodeInput) => CreateComponentNodeResult`
  - input: `CreateComponentNodeInput`
  - returns: `CreateComponentNodeResult`

## CreateComponentNodeInput

Kind: `type`
Module: `src/types/component-authoring.ts`
Source: `src/types/component-authoring.ts:17:1`

Explicit identity and component type of one unattached node.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| id | property | `string` | yes |  |
| type | property | `string` | yes |  |

## CreateComponentNodeResult

Kind: `unknown`
Module: `src/types/component-authoring.ts`
Source: `src/types/component-authoring.ts:22:1`

## createComponentPickerCatalog

Kind: `function`
Module: `src/features/component-authoring/domain/createComponentPickerCatalog.ts`
Source: `src/features/component-authoring/domain/createComponentPickerCatalog.ts:7:1`

List every authorable component for a picker, ordered by label and then component type.

### Signatures

- `() => readonly ComponentPickerCatalogEntry[]`
  - returns: `readonly ComponentPickerCatalogEntry[]`

## createManifestMasterDetailMutationInput

Kind: `function`
Module: `src/authoring/createManifestMasterDetailMutationInput.ts`
Source: `src/authoring/createManifestMasterDetailMutationInput.ts:9:1`

Strip host context from one projection request for `applyManifestMasterDetailMutation`.

### Signatures

- `(request: AnkhAuthoringMasterDetailMutationRequest) => ApplyManifestMasterDetailMutationInput`
  - request: `AnkhAuthoringMasterDetailMutationRequest`
  - returns: `ApplyManifestMasterDetailMutationInput`

## createManifestScreenMutationInput

Kind: `function`
Module: `src/authoring/createManifestScreenMutationInput.ts`
Source: `src/authoring/createManifestScreenMutationInput.ts:9:1`

Rebase one screen-detail projection request onto ScreenSpec for `applyManifestScreenMutation`.

### Signatures

- `(request: AnkhAuthoringScreenMutationRequest) => ApplyManifestScreenMutationInput`
  - request: `AnkhAuthoringScreenMutationRequest`
  - returns: `ApplyManifestScreenMutationInput`

## createMediaAssetId

Kind: `function`
Module: `src/authoring/createMediaAssetId.ts`
Source: `src/authoring/createMediaAssetId.ts:6:1`

Create a slug-like media id from a name that is unique within the keyed registry.

### Signatures

- `(name: string, registry?: MediaAssetRegistry) => string`
  - name: `string`
  - registry: `MediaAssetRegistry` (optional)
  - returns: `string`

## createMediaAssetReference

Kind: `function`
Module: `src/authoring/createMediaAssetReference.ts`
Source: `src/authoring/createMediaAssetReference.ts:4:1`

Create the canonical media-reference object for one media id.

### Signatures

- `(mediaId: string) => MediaAssetReference`
  - mediaId: `string`
  - returns: `MediaAssetReference`

## CreateProjectSeedResult

Kind: `type`
Module: `src/projectSeed.ts`
Source: `src/projectSeed.ts:40:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| createdFiles | property | `readonly string[]` | yes |  |
| projectPath | property | `string` | yes |  |

## createScreen

Kind: `function`
Module: `src/features/screen-management/domain/createScreen.ts`
Source: `src/features/screen-management/domain/createScreen.ts:17:1`

Add a blank screen to the screen registry without ever replacing an existing screen or claiming a
node identity that a screen tree or retained data binding already owns. Navigator routes and screen
ordering are not touched.

### Signatures

- `(manifest: TManifest, input: CreateBlankScreenInput) => CreateScreenResult<TManifest>`
  - input: `CreateBlankScreenInput`
  - manifest: `TManifest`
  - returns: `CreateScreenResult<TManifest>`

## CreateScreenResult

Kind: `unknown`
Module: `src/types/component-authoring.ts`
Source: `src/types/component-authoring.ts:41:1`

## createTemplateArtifact

Kind: `function`
Module: `src/templates/catalog.ts`
Source: `src/templates/catalog.ts:57:1`

Create an isolated manifest and the local image files referenced by that template.

### Signatures

- `(args: { readonly category: AppCategory; readonly slug: string; readonly name?: string; readonly projectSlug?: string; }) => TemplateArtifact`
  - args: `{ readonly category: AppCategory; readonly slug: string; readonly name?: string; readonly projectSlug?: string; }`
  - returns: `TemplateArtifact`

## createUrbanWaterMonitorOfficialEnvironmentalDataSources

Kind: `function`
Module: `src/templates/categories/business-productivity/urban-water-monitor/createOfficialEnvironmentalDataSources.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/createOfficialEnvironmentalDataSources.ts:34:1`

Compose the released official environmental-source descriptors and their explicit UWM targets.

The returned bindings are composition inputs, not live reads or a persistence pipeline. A host
executes the declared capability, keeps the provider result and its attribution intact, resolves
the internal source-dataset association, and only then invokes the target create operation.

### Signatures

- `() => UrbanWaterMonitorOfficialEnvironmentalDataSources`
  - returns: `UrbanWaterMonitorOfficialEnvironmentalDataSources`

## createUrlMediaAsset

Kind: `function`
Module: `src/authoring/createUrlMediaAsset.ts`
Source: `src/authoring/createUrlMediaAsset.ts:7:1`

Create a URL-backed media asset after validating and normalizing its credential-free HTTP URL.

### Signatures

- `(args: { readonly id: string; readonly kind: MediaAssetKind; readonly name: string; readonly url: string; }) => UrlMediaAssetResult`
  - args: `{ readonly id: string; readonly kind: MediaAssetKind; readonly name: string; readonly url: string; }`
  - returns: `UrlMediaAssetResult`

## default

Kind: `function`
Module: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/calculateUwmPollutantLoadScenario.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/calculateUwmPollutantLoadScenario.ts:14:1`

Calculate a pollutant-load screening scenario from caller-supplied runoff, concentration and
optional BGI assumptions. It records bounds directly and does not infer climate, retention or
contaminant fate.

### Signatures

- `(input: UwmPollutantLoadScenarioInput) => UwmPollutantLoadScenarioResult`
  - input: `UwmPollutantLoadScenarioInput`
  - returns: `UwmPollutantLoadScenarioResult`

## DESIGN_DENSITIES

Kind: `value`
Module: `src/design/category-types.ts`
Source: `src/design/category-types.ts:4:14`

## DESIGN_SHAPES

Kind: `value`
Module: `src/design/category-types.ts`
Source: `src/design/category-types.ts:7:14`

## DesignDensity

Kind: `unknown`
Module: `src/design/category-types.ts`
Source: `src/design/category-types.ts:5:1`

## DesignShape

Kind: `unknown`
Module: `src/design/category-types.ts`
Source: `src/design/category-types.ts:8:1`

## insertManifestUiNode

Kind: `function`
Module: `src/authoring/insert-manifest-ui-node.ts`
Source: `src/authoring/insert-manifest-ui-node.ts:22:1`

Immutably insert one explicitly supplied node, keeping every supplied identity.

### Signatures

- `(manifest: AppManifest, input: InsertManifestUiNodeInput) => ManifestUiNodeTreeMutationResult`
  - input: `InsertManifestUiNodeInput`
  - manifest: `AppManifest`
  - returns: `ManifestUiNodeTreeMutationResult`

## InsertManifestUiNodeInput

Kind: `type`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:147:1`

Insertion of one explicitly supplied node. `index` addresses the parent's default children, or the
named `slot` when given.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| index | property | `number` | yes |  |
| node | property | `UiNode` | yes |  |
| parentId | property | `string` | yes |  |
| screenId | property | `string` | no |  |
| slot | property | `string` | no |  |

## listComponentRecipeDescriptors

Kind: `function`
Module: `src/authoring/listComponentRecipeDescriptors.ts`
Source: `src/authoring/listComponentRecipeDescriptors.ts:19:1`

List the component recipes that the published ZORA theme recipe metadata declares. Token fields
are editable only when a theme that ZORA can compile is given, because their selectable references
come from it.

### Signatures

- `(theme?: ThemeConfig | undefined) => readonly ComponentRecipeDescriptor[]`
  - theme: `ThemeConfig | undefined` (optional)
  - returns: `readonly ComponentRecipeDescriptor[]`

## listMediaAssets

Kind: `function`
Module: `src/authoring/listMediaAssets.ts`
Source: `src/authoring/listMediaAssets.ts:5:1`

List manifest media assets, optionally filtered by kind, sorted by name.

### Signatures

- `(manifest: AppManifest, mediaKinds?: readonly ("image" | "audio" | "video" | "font" | "file")[] | undefined) => readonly MediaAsset[]`
  - manifest: `AppManifest`
  - mediaKinds: `readonly ("image" | "audio" | "video" | "font" | "file")[] | undefined` (optional)
  - returns: `readonly MediaAsset[]`

## listOAuthFixtures

Kind: `function`
Module: `src/fixtures/oauth.ts`
Source: `src/fixtures/oauth.ts:71:1`

### Signatures

- `() => OAuthFixtureDefinition[]`
  - returns: `OAuthFixtureDefinition[]`

## listTemplates

Kind: `function`
Module: `src/templates/catalog.ts`
Source: `src/templates/catalog.ts:30:1`

List the standalone templates discovered from the canonical template directory tree.

### Signatures

- `(category?: "books_reading" | "business_productivity" | "developer_tools" | "education_learning" | "entertainment_media" | "finance_money" | "food_drink" | "games" | "graphics_design" | "health_fitness" | "kids_family" | "lifestyle" | "medical" | "music_audio" | "navigation_travel" | "news_magazines" | "photo_video" | "reference" | "shopping_commerce" | "social_community" | "sports" | "utilities_tools" | "weather" | undefined) => readonly TemplateCatalogEntry[]`
  - category: `"books_reading" | "business_productivity" | "developer_tools" | "education_learning" | "entertainment_media" | "finance_money" | "food_drink" | "games" | "graphics_design" | "health_fitness" | "kids_family" | "lifestyle" | "medical" | "music_audio" | "navigation_travel" | "news_magazines" | "photo_video" | "reference" | "shopping_commerce" | "social_community" | "sports" | "utilities_tools" | "weather" | undefined` (optional)
  - returns: `readonly TemplateCatalogEntry[]`

## ManifestMasterDetailMutationDiagnostic

Kind: `type`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:223:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| code | property | `"invalid-manifest" \| "invalid-mutation" \| "missing-stack" \| "out-of-scope-mutation" \| "structure-mutation-rejected"` | yes |  |
| message | property | `string` | yes |  |

## ManifestScreenMutationDiagnostic

Kind: `type`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:53:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| code | property | `ManifestScreenMutationDiagnosticCode` | yes |  |
| message | property | `string` | yes |  |

## ManifestScreenMutationDiagnosticCode

Kind: `unknown`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:45:1`

## ManifestThemeMutationDiagnostic

Kind: `type`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:13:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| code | property | `ManifestThemeMutationDiagnosticCode` | yes |  |
| message | property | `string` | yes |  |

## ManifestThemeMutationDiagnosticCode

Kind: `unknown`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:4:1`

## ManifestUiNodeAuthoringDiagnostic

Kind: `type`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:100:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| code | property | `ManifestUiNodeAuthoringDiagnosticCode` | yes |  |
| message | property | `string` | yes |  |
| nodeId | property | `string` | yes |  |
| path | property | `string` | no |  |

## ManifestUiNodeAuthoringDiagnosticCode

Kind: `unknown`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:85:1`

## ManifestUiNodeTreeMutationResult

Kind: `unknown`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:172:1`

## materializeTemplateRevision

Kind: `function`
Module: `src/projectSeed.ts`
Source: `src/projectSeed.ts:64:1`

Materialize an approved manifest revision without regenerating it or accepting caller-supplied asset paths.

### Signatures

- `(request: MaterializeTemplateRevisionRequest) => Promise<CreateProjectSeedResult>`
  - request: `MaterializeTemplateRevisionRequest`
  - returns: `Promise<CreateProjectSeedResult>`

## MaterializeTemplateRevisionRequest

Kind: `type`
Module: `src/projectSeed.ts`
Source: `src/projectSeed.ts:46:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| cwd | property | `string` | yes |  |
| manifest | property | `AppManifest` | yes |  |
| projectSlug | property | `string` | yes |  |
| template | property | `{ readonly category: AppCategory; readonly slug: string; }` | yes |  |

## MediaAssetRemovalResult

Kind: `unknown`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:197:1`

## MediaAssetUsage

Kind: `unknown`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:187:1`

## moveBindingEvent

Kind: `function`
Module: `src/authoring/moveBindingEvent.ts`
Source: `src/authoring/moveBindingEvent.ts:12:1`

Immutably move one action within an event's explicitly ordered binding sequence.

### Signatures

- `(registry: ComponentDataBindingRegistry, node: UiNode, eventName: string, sourceIndex: number, destinationIndex: number) => ComponentDataBindingRegistry`
  - destinationIndex: `number`
  - eventName: `string`
  - node: `UiNode`
  - registry: `ComponentDataBindingRegistry`
  - sourceIndex: `number`
  - returns: `ComponentDataBindingRegistry`

## moveManifestUiNode

Kind: `function`
Module: `src/authoring/move-manifest-ui-node.ts`
Source: `src/authoring/move-manifest-ui-node.ts:40:1`

Immutably reorder or reparent one node within the ordered lists of its own screen.

### Signatures

- `(manifest: AppManifest, input: MoveManifestUiNodeInput) => ManifestUiNodeTreeMutationResult`
  - input: `MoveManifestUiNodeInput`
  - manifest: `AppManifest`
  - returns: `ManifestUiNodeTreeMutationResult`

## MoveManifestUiNodeInput

Kind: `type`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:159:1`

Move of one node within its screen. `index` addresses the destination list as it is after the node
has been taken out of its current position.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| index | property | `number` | yes |  |
| nodeId | property | `string` | yes |  |
| parentId | property | `string` | yes |  |
| screenId | property | `string` | no |  |
| slot | property | `string` | no |  |

## OAUTH_CALLBACK_ROUTE

Kind: `value`
Module: `src/fixtures/oauth.ts`
Source: `src/fixtures/oauth.ts:3:14`

## OAUTH_FIXTURE_IDS

Kind: `value`
Module: `src/fixtures/oauth.ts`
Source: `src/fixtures/oauth.ts:4:14`

## OAuthFixtureDefinition

Kind: `type`
Module: `src/fixtures/oauth.ts`
Source: `src/fixtures/oauth.ts:8:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| description | property | `string` | yes |  |
| id | property | `"google" \| "apple" \| "google-apple"` | yes |  |
| label | property | `string` | yes |  |
| oauth | property | `AuthOAuthConfig` | yes |  |

## OAuthFixtureId

Kind: `unknown`
Module: `src/fixtures/oauth.ts`
Source: `src/fixtures/oauth.ts:6:1`

## predictCalibratedEffect

Kind: `function`
Module: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/predictCalibratedEffect.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/predictCalibratedEffect.ts:12:1`

Evaluate only a supplied, versioned empirical effect relation inside its documented input range.
It does not infer calibration, toxicity, thresholds, or substance-to-effect relationships.

### Signatures

- `(input: { readonly model?: UwmCalibratedEffectModel; readonly sample?: UwmEffectSample; readonly input_value?: number; readonly input_unit?: string; }) => UwmEffectPredictionResult`
  - input: `{ readonly model?: UwmCalibratedEffectModel; readonly sample?: UwmEffectSample; readonly input_value?: number; readonly input_unit?: string; }`
  - returns: `UwmEffectPredictionResult`

## registerUrlMediaAsset

Kind: `function`
Module: `src/authoring/registerUrlMediaAsset.ts`
Source: `src/authoring/registerUrlMediaAsset.ts:10:1`

Register a credential-free URL as a new canonical media asset without replacing an existing entry.

### Signatures

- `(manifest: AppManifest, input: { readonly kind: MediaAssetKind; readonly name: string; readonly url: string; }) => UrlMediaRegistrationResult`
  - input: `{ readonly kind: MediaAssetKind; readonly name: string; readonly url: string; }`
  - manifest: `AppManifest`
  - returns: `UrlMediaRegistrationResult`

## removeBindingEvent

Kind: `function`
Module: `src/authoring/removeBindingEvent.ts`
Source: `src/authoring/removeBindingEvent.ts:12:1`

Immutably remove one indexed event action while retaining the remaining ordered event sequence.

### Signatures

- `(registry: ComponentDataBindingRegistry, node: UiNode, eventName: string, index: number) => ComponentDataBindingRegistry`
  - eventName: `string`
  - index: `number`
  - node: `UiNode`
  - registry: `ComponentDataBindingRegistry`
  - returns: `ComponentDataBindingRegistry`

## removeBindingProp

Kind: `function`
Module: `src/authoring/removeBindingProp.ts`
Source: `src/authoring/removeBindingProp.ts:12:1`

Immutably remove one prop binding and delete an otherwise empty component registry entry; an unbound property returns the registry unchanged.

### Signatures

- `(registry: ComponentDataBindingRegistry, node: UiNode, propName: string) => ComponentDataBindingRegistry`
  - node: `UiNode`
  - propName: `string`
  - registry: `ComponentDataBindingRegistry`
  - returns: `ComponentDataBindingRegistry`

## removeManifestUiNode

Kind: `function`
Module: `src/authoring/remove-manifest-ui-node.ts`
Source: `src/authoring/remove-manifest-ui-node.ts:25:1`

Immutably remove one non-root subtree together with the data bindings it alone owned.

### Signatures

- `(manifest: AppManifest, input: RemoveManifestUiNodeInput) => ManifestUiNodeTreeMutationResult`
  - input: `RemoveManifestUiNodeInput`
  - manifest: `AppManifest`
  - returns: `ManifestUiNodeTreeMutationResult`

## RemoveManifestUiNodeInput

Kind: `type`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:167:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| nodeId | property | `string` | yes |  |
| screenId | property | `string` | no |  |

## removeMediaAsset

Kind: `function`
Module: `src/authoring/removeMediaAsset.ts`
Source: `src/authoring/removeMediaAsset.ts:9:1`

Remove an unused media asset; reject when it is missing or still referenced by a node property, data binding, splash screen, or navigator branding or icon.

### Signatures

- `(manifest: AppManifest, mediaId: string) => MediaAssetRemovalResult`
  - manifest: `AppManifest`
  - mediaId: `string`
  - returns: `MediaAssetRemovalResult`

## removeScreen

Kind: `function`
Module: `src/authoring/removeScreen.ts`
Source: `src/authoring/removeScreen.ts:7:1`

Immutably remove one exact screen registry entry without treating the registry as ordered.

### Signatures

- `(manifest: TManifest, screenId: string) => ScreenAuthoringResult<TManifest>`
  - manifest: `TManifest`
  - screenId: `string`
  - returns: `ScreenAuthoringResult<TManifest>`

## resolveCategoryDesignPreset

Kind: `function`
Module: `src/presets/category-design.ts`
Source: `src/presets/category-design.ts:125:1`

Resolve category defaults and explicit overrides into canonical compact ThemeConfig source.

### Signatures

- `(category: "books_reading" | "business_productivity" | "developer_tools" | "education_learning" | "entertainment_media" | "finance_money" | "food_drink" | "games" | "graphics_design" | "health_fitness" | "kids_family" | "lifestyle" | "medical" | "music_audio" | "navigation_travel" | "news_magazines" | "photo_video" | "reference" | "shopping_commerce" | "social_community" | "sports" | "utilities_tools" | "weather", overrides?: CategoryDesignOverrides) => ResolvedCategoryDesignPreset`
  - category: `"books_reading" | "business_productivity" | "developer_tools" | "education_learning" | "entertainment_media" | "finance_money" | "food_drink" | "games" | "graphics_design" | "health_fitness" | "kids_family" | "lifestyle" | "medical" | "music_audio" | "navigation_travel" | "news_magazines" | "photo_video" | "reference" | "shopping_commerce" | "social_community" | "sports" | "utilities_tools" | "weather"`
  - overrides: `CategoryDesignOverrides` (optional)
  - returns: `ResolvedCategoryDesignPreset`

## ResolvedCategoryDesignPreset

Kind: `type`
Module: `src/presets/category-design.ts`
Source: `src/presets/category-design.ts:43:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| category | property | `"books_reading" \| "business_productivity" \| "developer_tools" \| "education_learning" \| "entertainment_media" \| "finance_money" \| "food_drink" \| "games" \| "graphics_design" \| "health_fitness" \| "kids_family" \| "lifestyle" \| "medical" \| "music_audio" \| "navigation_travel" \| "news_magazines" \| "photo_video" \| "reference" \| "shopping_commerce" \| "social_community" \| "sports" \| "utilities_tools" \| "weather"` | yes |  |
| density | property | `"compact" \| "comfortable" \| "spacious"` | yes |  |
| diagnostics | property | `readonly CategoryDesignDiagnostic[]` | yes |  |
| harmony | property | `"monochromatic" \| "analogous" \| "complementary" \| "splitComplementary" \| "triadic" \| "tetradic" \| "square"` | yes |  |
| preset | property | `import("/home/runner/work/templates/templates/src/index").CategoryPreset` | yes |  |
| primaryColor | property | `string` | yes |  |
| shape | property | `"sharp" \| "neutral" \| "soft"` | yes |  |
| themeConfig | property | `ThemeConfig` | yes |  |
| tonePairs | property | `Readonly<Record<ThemeMode, TonePairDefinition \| null>>` | yes |  |

## ResolvedManifestUiNode

Kind: `type`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:107:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| node | property | `UiNode` | yes |  |
| path | property | `string` | yes |  |
| screenId | property | `string` | yes |  |

## resolveManifestUiNode

Kind: `function`
Module: `src/authoring/resolve-manifest-ui-node.ts`
Source: `src/authoring/resolve-manifest-ui-node.ts:12:1`

Resolve one unambiguous UI node, optionally within one explicit canonical manifest screen.

### Signatures

- `(manifest: AppManifest, nodeId: string, screenId?: string | undefined) => ResolveManifestUiNodeResult`
  - manifest: `AppManifest`
  - nodeId: `string`
  - screenId: `string | undefined` (optional)
  - returns: `ResolveManifestUiNodeResult`

## ResolveManifestUiNodeResult

Kind: `unknown`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:113:1`

## resolveOAuthFixture

Kind: `function`
Module: `src/fixtures/oauth.ts`
Source: `src/fixtures/oauth.ts:75:1`

### Signatures

- `(id: "google" | "apple" | "google-apple") => OAuthFixtureDefinition`
  - id: `"google" | "apple" | "google-apple"`
  - returns: `OAuthFixtureDefinition`

## resolveTemplate

Kind: `function`
Module: `src/templates/catalog.ts`
Source: `src/templates/catalog.ts:48:1`

Resolve one standalone template by category and slug.

### Signatures

- `(category: "books_reading" | "business_productivity" | "developer_tools" | "education_learning" | "entertainment_media" | "finance_money" | "food_drink" | "games" | "graphics_design" | "health_fitness" | "kids_family" | "lifestyle" | "medical" | "music_audio" | "navigation_travel" | "news_magazines" | "photo_video" | "reference" | "shopping_commerce" | "social_community" | "sports" | "utilities_tools" | "weather", slug: string) => TemplateCatalogEntry`
  - category: `"books_reading" | "business_productivity" | "developer_tools" | "education_learning" | "entertainment_media" | "finance_money" | "food_drink" | "games" | "graphics_design" | "health_fitness" | "kids_family" | "lifestyle" | "medical" | "music_audio" | "navigation_travel" | "news_magazines" | "photo_video" | "reference" | "shopping_commerce" | "social_community" | "sports" | "utilities_tools" | "weather"`
  - slug: `string`
  - returns: `TemplateCatalogEntry`

## ScreenAuthoringResult

Kind: `unknown`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:183:1`

## searchTemplates

Kind: `function`
Module: `src/templates/catalog.ts`
Source: `src/templates/catalog.ts:37:1`

Search the canonical template catalog by published metadata.

### Signatures

- `(query: string) => readonly TemplateCatalogEntry[]`
  - query: `string`
  - returns: `readonly TemplateCatalogEntry[]`

## SplashScreenResizeMode

Kind: `unknown`
Module: `node_modules/@ankhorage/contracts/dist/types.d.ts`
Source: `node_modules/@ankhorage/contracts/dist/types.d.ts:220:1`

## SplashScreenSpec

Kind: `type`
Module: `node_modules/@ankhorage/contracts/dist/types.d.ts`
Source: `node_modules/@ankhorage/contracts/dist/types.d.ts:225:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| backgroundColor | property | `string` | no |  |
| dark | property | `SplashScreenModeSpec` | no |  |
| image | property | `MediaAssetReference` | no |  |
| imageWidth | property | `number` | no |  |
| resizeMode | property | `SplashScreenResizeMode` | no |  |

## TemplateArtifact

Kind: `type`
Module: `src/templates/catalog.ts`
Source: `src/templates/catalog.ts:24:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| assets | property | `readonly TemplateImageAsset[]` | yes |  |
| manifest | property | `AppManifest` | yes |  |

## TemplateAuthoringState

Kind: `unknown`
Module: `src/authoring/compose-category-manifest.ts`
Source: `src/authoring/compose-category-manifest.ts:20:1`

## TemplateCatalogEntry

Kind: `type`
Module: `src/templates/catalog.ts`
Source: `src/templates/catalog.ts:12:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| category | property | `"books_reading" \| "business_productivity" \| "developer_tools" \| "education_learning" \| "entertainment_media" \| "finance_money" \| "food_drink" \| "games" \| "graphics_design" \| "health_fitness" \| "kids_family" \| "lifestyle" \| "medical" \| "music_audio" \| "navigation_travel" \| "news_magazines" \| "photo_video" \| "reference" \| "shopping_commerce" \| "social_community" \| "sports" \| "utilities_tools" \| "weather"` | yes |  |
| createAppManifest | property | `() => AppManifest` | yes |  |
| name | property | `string` | yes |  |
| selector | property | `string` | yes |  |
| slug | property | `string` | yes |  |
| sourceRoot | property | `string` | yes |  |

## TemplateCompositionDiagnostic

Kind: `type`
Module: `src/authoring/compose-category-manifest.ts`
Source: `src/authoring/compose-category-manifest.ts:33:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| code | property | `TemplateCompositionDiagnosticCode` | yes |  |
| message | property | `string` | yes |  |
| nodeId | property | `string` | no |  |
| path | property | `string` | yes |  |
| requestedCapability | property | `string` | no |  |
| severity | property | `"error" \| "warning"` | yes |  |

## TemplateCompositionDiagnosticCode

Kind: `unknown`
Module: `src/authoring/compose-category-manifest.ts`
Source: `src/authoring/compose-category-manifest.ts:22:1`

## TemplateCompositionStatus

Kind: `unknown`
Module: `src/authoring/compose-category-manifest.ts`
Source: `src/authoring/compose-category-manifest.ts:21:1`

## TemplateDefinition

Kind: `type`
Module: `src/templates/catalog.ts`
Source: `src/templates/catalog.ts:5:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| category | property | `"books_reading" \| "business_productivity" \| "developer_tools" \| "education_learning" \| "entertainment_media" \| "finance_money" \| "food_drink" \| "games" \| "graphics_design" \| "health_fitness" \| "kids_family" \| "lifestyle" \| "medical" \| "music_audio" \| "navigation_travel" \| "news_magazines" \| "photo_video" \| "reference" \| "shopping_commerce" \| "social_community" \| "sports" \| "utilities_tools" \| "weather"` | yes |  |
| createAppManifest | property | `() => AppManifest` | yes |  |
| slug | property | `string` | yes |  |
| sourceRoot | property | `string` | yes |  |

## TemplateImageAsset

Kind: `type`
Module: `src/templates/catalog.ts`
Source: `src/templates/catalog.ts:17:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| contentType | property | `string` | no |  |
| mediaId | property | `string` | yes |  |
| sourcePath | property | `string` | yes |  |
| targetPath | property | `string` | yes |  |

## updateManifestUiNodeProperty

Kind: `function`
Module: `src/authoring/update-manifest-ui-node-property.ts`
Source: `src/authoring/update-manifest-ui-node-property.ts:26:1`

Immutably update one literal instance-authorable manifest property through ZORA metadata. Color
references are checked in the theme and modes Contracts applies to the node, including a
registered `themeId` scope. ZORA does not yet fully resolve such a scope, so an accepted
reference there does not imply that it renders from the scoped theme. A media property takes a
reference to a compatible registered asset, or `null` to remove the reference it holds.

### Signatures

- `(manifest: AppManifest, input: UpdateManifestUiNodePropertyInput) => UpdateManifestUiNodePropertyResult`
  - input: `UpdateManifestUiNodePropertyInput`
  - manifest: `AppManifest`
  - returns: `UpdateManifestUiNodePropertyResult`

## UpdateManifestUiNodePropertyInput

Kind: `type`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:124:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| nodeId | property | `string` | yes |  |
| property | property | `string` | yes |  |
| screenId | property | `string` | no |  |
| value | property | `unknown` | yes |  |

## UpdateManifestUiNodePropertyResult

Kind: `unknown`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:131:1`

## updateScreenMetadata

Kind: `function`
Module: `src/authoring/updateScreenMetadata.ts`
Source: `src/authoring/updateScreenMetadata.ts:7:1`

Immutably update one screen's metadata without changing its identity, UI tree, or requirements.

### Signatures

- `(manifest: TManifest, screenId: string, metadata: ScreenMetadataSpec) => ScreenAuthoringResult<TManifest>`
  - manifest: `TManifest`
  - metadata: `ScreenMetadataSpec`
  - screenId: `string`
  - returns: `ScreenAuthoringResult<TManifest>`

## updateScreenRequirements

Kind: `function`
Module: `src/authoring/updateScreenRequirements.ts`
Source: `src/authoring/updateScreenRequirements.ts:7:1`

Immutably replace one screen's explicit requirements and omit empty requirement families.

### Signatures

- `(manifest: TManifest, screenId: string, requirements: ScreenRequirements | undefined) => ScreenAuthoringResult<TManifest>`
  - manifest: `TManifest`
  - requirements: `ScreenRequirements | undefined`
  - screenId: `string`
  - returns: `ScreenAuthoringResult<TManifest>`

## upsertBindingProp

Kind: `function`
Module: `src/authoring/upsertBindingProp.ts`
Source: `src/authoring/upsertBindingProp.ts:12:1`

Immutably add or replace one prop binding while normalizing component identity in the manifest binding registry.

### Signatures

- `(registry: ComponentDataBindingRegistry, node: UiNode, propName: string, binding: PropBinding) => ComponentDataBindingRegistry`
  - binding: `PropBinding`
  - node: `UiNode`
  - propName: `string`
  - registry: `ComponentDataBindingRegistry`
  - returns: `ComponentDataBindingRegistry`

## upsertMediaAsset

Kind: `function`
Module: `src/authoring/upsertMediaAsset.ts`
Source: `src/authoring/upsertMediaAsset.ts:5:1`

Immutably insert or replace a keyed media asset in the manifest media registry.

### Signatures

- `(manifest: AppManifest, asset: MediaAsset) => AppManifest`
  - asset: `MediaAsset`
  - manifest: `AppManifest`
  - returns: `AppManifest`

## upsertScreen

Kind: `function`
Module: `src/authoring/upsertScreen.ts`
Source: `src/authoring/upsertScreen.ts:7:1`

Immutably add or replace one screen registry entry using its Contracts-owned identity.

### Signatures

- `(manifest: TManifest, screen: ScreenSpec) => ScreenAuthoringResult<TManifest>`
  - manifest: `TManifest`
  - screen: `ScreenSpec`
  - returns: `ScreenAuthoringResult<TManifest>`

## UrbanWaterMonitorEnvironmentalBinding

Kind: `type`
Module: `src/templates/categories/business-productivity/urban-water-monitor/createOfficialEnvironmentalDataSources.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/createOfficialEnvironmentalDataSources.ts:14:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| capability | property | ``api.${string}.${string}`` | yes |  |
| evidenceClass | property | `"measured" \| "modelled" \| "source-metadata"` | yes |  |
| freshness | property | `"provider-reported" \| "unavailable"` | yes |  |
| targetOperation | property | ``api.urban-water-monitor.${string}.create`` | yes |  |

## UrbanWaterMonitorOfficialEnvironmentalDataSources

Kind: `type`
Module: `src/templates/categories/business-productivity/urban-water-monitor/createOfficialEnvironmentalDataSources.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/createOfficialEnvironmentalDataSources.ts:22:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| apis | property | `ApiDefinitionRegistry` | yes |  |
| bindings | property | `Readonly<Record<string, UrbanWaterMonitorEnvironmentalBinding>>` | yes |  |

## UrlMediaAssetResult

Kind: `unknown`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:209:1`

## UrlMediaRegistrationResult

Kind: `unknown`
Module: `src/types/manifest-authoring.ts`
Source: `src/types/manifest-authoring.ts:205:1`

## UWM_SCIENTIFIC_EXCHANGE_PROFILE

Kind: `value`
Module: `src/templates/categories/business-productivity/urban-water-monitor/constants/scientificExchangeProfile.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/constants/scientificExchangeProfile.ts:5:14`

## UwmBgiBioassayComparison

Kind: `type`
Module: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/types/effectAnalysis.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/types/effectAnalysis.ts:96:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| difference | property | `number` | yes |  |
| effluent | property | `UwmBgiBioassayMeasurement` | yes |  |
| influent | property | `UwmBgiBioassayMeasurement` | yes |  |
| relative_difference | property | `number` | yes |  |

## UwmBgiBioassayMeasurement

Kind: `type`
Module: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/types/effectAnalysis.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/types/effectAnalysis.ts:83:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| bioassay | property | `UwmBioassayRecord` | yes |  |
| pairing | property | `UwmBgiPairingBasis` | yes |  |

## UwmBgiPairingBasis

Kind: `type`
Module: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/types/effectAnalysis.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/types/effectAnalysis.ts:74:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| coverage_basis | property | `string` | yes |  |
| flow_basis | property | `string` | yes |  |
| pair_id | property | `string` | yes |  |
| role | property | `"influent" \| "effluent"` | yes |  |
| sample | property | `UwmEffectSample` | yes |  |

## UwmBgiTreatmentAssumptions

Kind: `type`
Module: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts:43:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| basis | property | `string` | yes |  |
| retainedPollutantFraction | property | `UwmScenarioRange` | yes |  |
| treatedRunoffFraction | property | `UwmScenarioRange` | yes |  |

## UwmBioassayEffectComparison

Kind: `type`
Module: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/types/effectAnalysis.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/types/effectAnalysis.ts:89:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| difference | property | `number` | yes |  |
| estimate | property | `UwmEffectModelEstimate` | yes |  |
| measurement | property | `UwmBioassayMeasurement` | yes |  |

## UwmBioassayMeasurement

Kind: `type`
Module: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/types/effectAnalysis.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/types/effectAnalysis.ts:28:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| bioassay | property | `UwmBioassayRecord` | yes |  |
| sample | property | `UwmEffectSample` | yes |  |

## UwmBioassayRecord

Kind: `type`
Module: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/types/effectAnalysis.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/types/effectAnalysis.ts:2:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| assay_name | property | `string` | yes |  |
| effect_endpoint | property | `string` | yes |  |
| id | property | `string` | yes |  |
| method | property | `string` | yes |  |
| provenance | property | `unknown` | no |  |
| qualifier | property | `string` | no |  |
| quality_status | property | `"unreviewed" \| "accepted" \| "flagged" \| "rejected"` | yes |  |
| raw_value | property | `string` | no |  |
| sample_id | property | `string` | yes |  |
| source_record_id | property | `string` | no |  |
| uncertainty | property | `number` | no |  |
| uncertainty_basis | property | `string` | no |  |
| unit | property | `string` | no |  |
| value | property | `number` | no |  |
| value_state | property | `"quantified" \| "below_loq" \| "non_detect" \| "not_measured" \| "unknown"` | yes |  |

## UwmCalibratedEffectModel

Kind: `type`
Module: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/types/effectAnalysis.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/types/effectAnalysis.ts:34:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| assay_name | property | `string` | yes |  |
| calibration | property | `{ readonly provenance: string; readonly relation?: { readonly kind: "linear"; readonly intercept: number; readonly slope: number; }; readonly reported_uncertainty?: number; readonly uncertainty_basis?: string; }` | no |  |
| effect_endpoint | property | `string` | yes |  |
| id | property | `string` | yes |  |
| input_name | property | `string` | yes |  |
| input_range | property | `{ readonly minimum: number; readonly maximum: number; }` | yes |  |
| input_unit | property | `string` | yes |  |
| method | property | `string` | yes |  |
| output_unit | property | `string` | yes |  |
| version | property | `string` | yes |  |

## UwmCatchmentRunoffVolume

Kind: `type`
Module: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts:32:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| areaUnit | property | `"m2"` | yes |  |
| catchmentArea | property | `UwmScenarioRange` | yes |  |
| coefficientUnit | property | `"1"` | yes |  |
| kind | property | `"catchment_runoff"` | yes |  |
| precipitationDepth | property | `UwmScenarioRange` | yes |  |
| precipitationUnit | property | `"mm"` | yes |  |
| runoffCoefficient | property | `UwmScenarioRange` | yes |  |

## uwmEffectAnalysisRules

Kind: `value`
Module: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/uwmEffectAnalysisRules.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/uwmEffectAnalysisRules.ts:6:14`

Pure Urban Water Monitor effect-analysis rules for an authorized record-loading host.

## UwmEffectModelEstimate

Kind: `type`
Module: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/types/effectAnalysis.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/types/effectAnalysis.ts:57:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| input_name | property | `string` | yes |  |
| input_unit | property | `string` | yes |  |
| input_value | property | `number` | yes |  |
| model | property | `Pick<UwmCalibratedEffectModel, "id" \| "version" \| "assay_name" \| "effect_endpoint" \| "method" \| "output_unit"> & { readonly calibration_provenance: string; }` | yes |  |
| sample | property | `UwmEffectSample` | yes |  |
| uncertainty | property | `number` | no |  |
| uncertainty_basis | property | `string` | no |  |
| value | property | `number` | yes |  |

## UwmEffectPredictionResult

Kind: `unknown`
Module: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/types/effectAnalysis.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/types/effectAnalysis.ts:104:1`

## UwmEffectSample

Kind: `type`
Module: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/types/effectAnalysis.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/effect-analysis/types/effectAnalysis.ts:21:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| id | property | `string` | yes |  |
| interval_end | property | `string` | yes |  |
| interval_start | property | `string` | yes |  |

## uwmEventRules

Kind: `value`
Module: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/uwmEventRules.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/uwmEventRules.ts:12:14`

The Urban Water Monitor event rules, for a host to inject as its `UwmEventRules`. They are pure:
the host loads the records its caller may see and passes them through.

## UwmMeasuredRunoffVolume

Kind: `type`
Module: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts:25:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| kind | property | `"measured_runoff_volume"` | yes |  |
| unit | property | `"m3"` | yes |  |
| volume | property | `UwmScenarioRange` | yes |  |

## UwmModelEstimateCandidate

Kind: `unknown`
Module: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts:65:1`

## UwmPollutantLoadDiagnostic

Kind: `type`
Module: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts:76:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| kind | property | `"missing_input" \| "incompatible_input"` | yes |  |
| message | property | `string` | yes |  |

## UwmPollutantLoadRange

Kind: `type`
Module: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts:68:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| lower | property | `number` | yes |  |
| point | property | `number` | yes |  |
| unit | property | `"kg"` | yes |  |
| upper | property | `number` | yes |  |

## UwmPollutantLoadScenarioComparison

Kind: `unknown`
Module: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts:101:1`

## UwmPollutantLoadScenarioInput

Kind: `type`
Module: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts:50:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| bgiTreatment | property | `UwmBgiTreatmentAssumptions` | no |  |
| concentration | property | `UwmScenarioRange` | yes |  |
| concentrationUnit | property | `"mg/L"` | yes |  |
| eventId | property | `string` | no |  |
| intervalEnd | property | `string` | yes |  |
| intervalStart | property | `string` | yes |  |
| locationId | property | `string` | no |  |
| pollutant | property | `string` | yes |  |
| provenance | property | `UwmScenarioProvenance` | yes |  |
| runoff | property | `UwmCatchmentRunoffVolume \| UwmMeasuredRunoffVolume` | yes |  |
| scenarioId | property | `string` | yes |  |

## UwmPollutantLoadScenarioResult

Kind: `unknown`
Module: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts:82:1`

## UwmScenarioProvenance

Kind: `type`
Module: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts:17:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| inputBasis | property | `string` | yes |  |
| modelName | property | `string` | yes |  |
| modelVersion | property | `string` | yes |  |
| sources | property | `readonly UwmScenarioSource[]` | yes |  |

## UwmScenarioRange

Kind: `type`
Module: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts:4:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| lower | property | `number` | yes |  |
| point | property | `number` | yes |  |
| upper | property | `number` | yes |  |

## UwmScenarioSource

Kind: `type`
Module: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts`
Source: `src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.ts:11:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| basis | property | `string` | yes |  |
| reference | property | `string` | yes |  |

## validateTemplateManifest

Kind: `function`
Module: `src/authoring/compose-category-manifest.ts`
Source: `src/authoring/compose-category-manifest.ts:64:1`

Validate one canonical manifest for catalog registration or release finalization.

### Signatures

- `(manifest: AppManifest, authoringState?: TemplateAuthoringState) => CategoryAppManifestComposition`
  - authoringState: `TemplateAuthoringState` (optional)
  - manifest: `AppManifest`
  - returns: `CategoryAppManifestComposition`
