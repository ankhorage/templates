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
  AnkhAuthoringScreenDraftContext,
  AnkhAuthoringScreenMutationRequest,
  AnkhAuthoringStateSource,
  AnkhAuthoringThemeMutationRequest,
  AnkhComponentPicker,
  AnkhComponentPickerPlacement,
  AnkhComponentPickerRequest,
  AnkhLayerTree,
  AnkhLayerTreeOperation,
  AnkhLayerTreeRequest,
  ApplyAnkhAuthoringDraftMutationInput,
  ApplyAnkhAuthoringDraftMutationResult,
  ApplyAnkhMediaDraftMutationInput,
  ApplyAnkhMediaDraftMutationResult,
  ApplyAnkhScreenDraftMutationInput,
  ApplyAnkhScreenDraftMutationResult,
  ApplyManifestMasterDetailMutationInput,
  ApplyManifestMasterDetailMutationResult,
  ApplyManifestScreenMutationInput,
  ApplyManifestScreenMutationResult,
  ApplyManifestThemeMutationInput,
  ApplyManifestThemeMutationResult,
  ComponentPickerCatalogEntry,
  ComponentRecipeDescriptor,
  CreateAnkhComponentPickerInput,
  CreateAnkhLayerTreeInput,
  CreateBlankScreenInput,
  CreateBlankScreenSpecResult,
  CreateComponentNodeInput,
  CreateComponentNodeResult,
  CreateScreenResult,
  ManifestMasterDetailMutationDiagnostic,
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
  applyAnkhScreenDraftMutation,
  applyManifestMasterDetailMutation,
  applyManifestScreenMutation,
  applyManifestThemeMutation,
  collectMediaAssetUsages,
  createAnkhComponentPicker,
  createAnkhLayerTree,
  createBlankScreenSpec,
  createComponentNode,
  createComponentPickerCatalog,
  createManifestMasterDetailMutationInput,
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
export { UWM_SCIENTIFIC_EXCHANGE_PROFILE } from './templates/categories/business-productivity/urban-water-monitor/constants/scientificExchangeProfile.js';
export {
  createUrbanWaterMonitorOfficialEnvironmentalDataSources,
  type UrbanWaterMonitorEnvironmentalBinding,
  type UrbanWaterMonitorOfficialEnvironmentalDataSources,
} from './templates/categories/business-productivity/urban-water-monitor/createOfficialEnvironmentalDataSources.js';
export { compareBgiBioassayMeasurements } from './templates/categories/business-productivity/urban-water-monitor/effect-analysis/compareBgiBioassayMeasurements.js';
export { compareBioassayEffectEstimates } from './templates/categories/business-productivity/urban-water-monitor/effect-analysis/compareBioassayEffectEstimates.js';
export { predictCalibratedEffect } from './templates/categories/business-productivity/urban-water-monitor/effect-analysis/predictCalibratedEffect.js';
export type {
  UwmBgiBioassayComparison,
  UwmBgiBioassayMeasurement,
  UwmBgiPairingBasis,
  UwmBioassayEffectComparison,
  UwmBioassayMeasurement,
  UwmBioassayRecord,
  UwmCalibratedEffectModel,
  UwmEffectModelEstimate,
  UwmEffectPredictionResult,
  UwmEffectSample,
} from './templates/categories/business-productivity/urban-water-monitor/effect-analysis/types/effectAnalysis.js';
export { uwmEffectAnalysisRules } from './templates/categories/business-productivity/urban-water-monitor/effect-analysis/uwmEffectAnalysisRules.js';
export { default as calculateUwmPollutantLoadScenario } from './templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/calculateUwmPollutantLoadScenario.js';
export { default as compareUwmPollutantLoadScenarios } from './templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/compareUwmPollutantLoadScenarios.js';
export type {
  UwmBgiTreatmentAssumptions,
  UwmCatchmentRunoffVolume,
  UwmMeasuredRunoffVolume,
  UwmModelEstimateCandidate,
  UwmPollutantLoadDiagnostic,
  UwmPollutantLoadRange,
  UwmPollutantLoadScenarioComparison,
  UwmPollutantLoadScenarioInput,
  UwmPollutantLoadScenarioResult,
  UwmScenarioProvenance,
  UwmScenarioRange,
  UwmScenarioSource,
} from './templates/categories/business-productivity/urban-water-monitor/event-monitoring/scenarios/types.js';
export { uwmEventRules } from './templates/categories/business-productivity/urban-water-monitor/event-monitoring/uwmEventRules.js';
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
