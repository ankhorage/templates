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
export {
  type AnkhAuthoringConfiguration,
  createAnkhAuthoringConfiguration,
  type CreateAnkhAuthoringConfigurationInput,
} from './authoring/createAnkhAuthoringConfiguration.js';
export type {
  MediaAssetRemovalResult,
  MediaAssetUsage,
  ScreenAuthoringResult,
  UrlMediaAssetResult,
} from './authoring/index.js';
export {
  appendBindingEvent,
  collectMediaAssetUsages,
  createMediaAssetId,
  createMediaAssetReference,
  createUrlMediaAsset,
  listMediaAssets,
  removeBindingProp,
  removeMediaAsset,
  updateScreenMetadata,
  updateScreenRequirements,
  upsertBindingProp,
  upsertMediaAsset,
} from './authoring/index.js';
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
  type TemplateArtifact,
  type TemplateCatalogEntry,
  type TemplateDefinition,
  type TemplateImageAsset,
} from './templates/catalog.js';
export type {
  AnkhAuthoringMutationCapabilities,
  AnkhAuthoringOwnerGap,
  AnkhAuthoringRoute,
  AnkhAuthoringRouteAvailability,
  AnkhAuthoringRouteId,
} from './types/ankh-authoring.js';
export type {
  ManifestUiNodeAuthoringDiagnostic,
  ManifestUiNodeAuthoringDiagnosticCode,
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
