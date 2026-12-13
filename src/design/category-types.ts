import type { TonePairId } from '@ankhorage/color-theory';
import type { AppCategory, ThemeConfig } from '@ankhorage/contracts';

export const DESIGN_DENSITIES = ['compact', 'comfortable', 'spacious'] as const;
export type DesignDensity = (typeof DESIGN_DENSITIES)[number];

export const DESIGN_SHAPES = ['sharp', 'neutral', 'soft'] as const;
export type DesignShape = (typeof DESIGN_SHAPES)[number];

export interface CategoryPreset {
  readonly bodyFontCandidates: readonly [string, ...string[]];
  readonly category: AppCategory;
  readonly defaultName: string;
  readonly defaultSlug: string;
  readonly density: DesignDensity;
  readonly designIntent: string;
  readonly focusAreas: readonly [string, string, string];
  readonly headingFontCandidates: readonly string[];
  readonly headingStrategy: 'auto-pair' | 'same';
  readonly label: string;
  readonly recommendedHarmonies: readonly [
    ThemeConfig['light']['harmony'],
    ...ThemeConfig['light']['harmony'][],
  ];
  readonly recommendedPrimaryColors: readonly [string, ...string[]];
  readonly shape: DesignShape;
  readonly specialistFontCandidates: readonly {
    readonly family: string;
    readonly usage: string;
  }[];
  readonly summary: string;
  readonly tonePairs: Readonly<Record<'dark' | 'light', TonePairId>>;
}

interface ExistingCategoryPresetSnapshot {
  readonly defaultName: string;
  readonly defaultSlug: string;
  readonly focusAreas: readonly [string, string, string];
  readonly harmony: ThemeConfig['light']['harmony'];
  readonly label: string;
  readonly primaryColor: string;
  readonly summary: string;
}

interface SuppliedCategoryPresetSnapshot {
  readonly bodyFontCandidates: readonly [string, ...string[]];
  readonly darkTonePair: TonePairId;
  readonly density: DesignDensity;
  readonly designIntent: string;
  readonly harmony: ThemeConfig['light']['harmony'];
  readonly headingFontCandidates: readonly string[];
  readonly headingStrategy: 'auto-pair' | 'same';
  readonly lightTonePair: TonePairId;
  readonly primaryColor: string;
  readonly shape: DesignShape;
  readonly specialistFontCandidates: readonly {
    readonly family: string;
    readonly usage: string;
  }[];
}

export interface CategoryPresetReconciliationSource {
  readonly category: AppCategory;
  readonly existing: ExistingCategoryPresetSnapshot;
  readonly supplied: SuppliedCategoryPresetSnapshot;
}

export type CategoryPresetReconciliationDecision =
  'adopted-supplied' | 'ordered-both' | 'preserved-existing' | 'sources-agree';

export interface CategoryPresetFieldReconciliation {
  readonly decision: CategoryPresetReconciliationDecision;
  readonly field: string;
  readonly reason: string;
}

export interface CategoryPresetReconciliationReport {
  readonly category: AppCategory;
  readonly fields: readonly CategoryPresetFieldReconciliation[];
  readonly source: CategoryPresetReconciliationSource;
}
