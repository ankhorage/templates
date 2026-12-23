export {
  assertTemplateManifestReady,
  type CategoryAppManifestComposition,
  composeCategoryAppManifest,
  type ComposeCategoryAppManifestInput,
  type TemplateAuthoringState,
  type TemplateCompositionDiagnostic,
  type TemplateCompositionDiagnosticCode,
  type TemplateCompositionStatus,
  validateTemplateManifest,
} from './authoring/compose-category-manifest.js';
export type {
  AnkhAuthoringDraftContext,
  AnkhAuthoringDraftMutationRequest,
  AnkhAuthoringInputContext,
  AnkhAuthoringMediaDraft,
  AnkhAuthoringMediaDraftContext,
  AnkhAuthoringScreenMutationRequest,
  AnkhAuthoringThemeMutationRequest,
  ApplyAnkhAuthoringDraftMutationInput,
  ApplyAnkhAuthoringDraftMutationResult,
  ApplyAnkhMediaDraftMutationInput,
  ApplyAnkhMediaDraftMutationResult,
  ApplyManifestScreenMutationInput,
  ApplyManifestScreenMutationResult,
  ApplyManifestThemeMutationInput,
  ApplyManifestThemeMutationResult,
  ComponentPickerCatalogEntry,
  ComponentRecipeDescriptor,
  CreateBlankScreenInput,
  CreateBlankScreenSpecResult,
  CreateComponentNodeInput,
  CreateComponentNodeResult,
  CreateScreenResult,
  ManifestScreenMutationDiagnostic,
  ManifestScreenMutationDiagnosticCode,
  ManifestThemeMutationDiagnostic,
  ManifestThemeMutationDiagnosticCode,
  MediaAssetRemovalResult,
  MediaAssetUsage,
  ScreenAuthoringResult,
  UrlMediaAssetResult,
  UrlMediaRegistrationResult,
} from './authoring/index.js';
export {
  appendBindingEvent,
  applyAnkhAuthoringDraftMutation,
  applyAnkhMediaDraftMutation,
  applyManifestScreenMutation,
  applyManifestThemeMutation,
  collectMediaAssetUsages,
  createBlankScreenSpec,
  createComponentNode,
  createComponentPickerCatalog,
  createManifestScreenMutationInput,
  createMediaAssetId,
  createMediaAssetReference,
  createScreen,
  createUrlMediaAsset,
  listComponentRecipeDescriptors,
  listMediaAssets,
  moveBindingEvent,
  registerUrlMediaAsset,
  removeBindingEvent,
  removeBindingProp,
  removeMediaAsset,
  removeScreen,
  updateScreenMetadata,
  updateScreenRequirements,
  upsertBindingProp,
  upsertMediaAsset,
  upsertScreen,
} from './authoring/index.js';
export { insertManifestUiNode } from './authoring/insert-manifest-ui-node.js';
export { moveManifestUiNode } from './authoring/move-manifest-ui-node.js';
export { removeManifestUiNode } from './authoring/remove-manifest-ui-node.js';
export { resolveManifestUiNode } from './authoring/resolve-manifest-ui-node.js';
export { updateManifestUiNodeProperty } from './authoring/update-manifest-ui-node-property.js';
export { CAPABILITIES } from './capabilities/index.js';
export {
  DESIGN_DENSITIES,
  DESIGN_SHAPES,
  type DesignDensity,
  type DesignShape,
} from './design/category-types.js';
export {
  listOAuthFixtures,
  OAUTH_CALLBACK_ROUTE,
  OAUTH_FIXTURE_IDS,
  type OAuthFixtureDefinition,
  type OAuthFixtureId,
  resolveOAuthFixture,
} from './fixtures/oauth.js';
export {
  type CategoryDesignDiagnostic,
  type CategoryDesignDiagnosticCode,
  type CategoryDesignOverrides,
  compileCategoryDesign,
  type CompiledCategoryDesign,
  resolveCategoryDesignPreset,
  type ResolvedCategoryDesignPreset,
} from './presets/category-design.js';
export {
  CATEGORY_PRESET_RECONCILIATION,
  CATEGORY_PRESETS,
  type CategoryPreset,
  type CategoryPresetFieldReconciliation,
  type CategoryPresetReconciliationDecision,
  type CategoryPresetReconciliationReport,
} from './presets/category-presets.js';
export {
  type CreateProjectSeedResult,
  materializeTemplateRevision,
  type MaterializeTemplateRevisionRequest,
} from './projectSeed.js';
export {
  createTemplateArtifact,
  listTemplates,
  resolveTemplate,
  searchTemplates,
  type TemplateArtifact,
  type TemplateCatalogEntry,
  type TemplateDefinition,
  type TemplateImageAsset,
} from './templates/catalog.js';
export type {
  InsertManifestUiNodeInput,
  ManifestUiNodeAuthoringDiagnostic,
  ManifestUiNodeAuthoringDiagnosticCode,
  ManifestUiNodeTreeMutationResult,
  MoveManifestUiNodeInput,
  RemoveManifestUiNodeInput,
  ResolvedManifestUiNode,
  ResolveManifestUiNodeResult,
  UpdateManifestUiNodePropertyInput,
  UpdateManifestUiNodePropertyResult,
} from './types/manifest-authoring.js';
export {
  APP_CATEGORIES,
  type AppCategory,
  type SplashScreenResizeMode,
  type SplashScreenSpec,
} from '@ankhorage/contracts';
