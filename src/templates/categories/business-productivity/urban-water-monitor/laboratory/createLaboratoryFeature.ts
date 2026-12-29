import type { ComponentDataBindingRegistry, ScreenSpec } from '@ankhorage/contracts';

import createBioassayScreen from './createBioassayScreen.js';
import createLabResultsScreen from './createLabResultsScreen.js';
import createPollutantLibraryScreen from './createPollutantLibraryScreen.js';
import createQualityReviewScreen from './createQualityReviewScreen.js';

/***
 * Export the laboratory screens, routes and bindings for the composing manifest, which also has to
 * add the data source of `createUrbanWaterMonitorDatabase`; Projects composes the published host
 * operations into that API.
 */
export default function createLaboratoryFeature(): {
  readonly screens: Readonly<Record<string, ScreenSpec>>;
  readonly routes: readonly {
    readonly name: string;
    readonly path: string;
    readonly screenId: string;
  }[];
  readonly dataBindings: ComponentDataBindingRegistry;
} {
  const parts = [
    { path: '/science/substances', ...createPollutantLibraryScreen() },
    { path: '/science/results', ...createLabResultsScreen() },
    { path: '/science/bioassays', ...createBioassayScreen() },
    { path: '/science/quality', ...createQualityReviewScreen() },
  ];
  return {
    screens: Object.fromEntries(parts.map(({ screen }) => [screen.id, screen])),
    routes: parts.map(({ screen, path }) => ({
      name: screen.id,
      path,
      expoRouterPath: path.slice(1),
      screenId: screen.id,
    })),
    dataBindings: Object.assign({}, ...parts.map(({ bindings }) => bindings)),
  };
}
