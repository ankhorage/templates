import type { AppManifest, ComponentDataBindingRegistry } from '@ankhorage/contracts';

import { UWM_EVENT_ROUTES } from './constants/eventMonitoring.js';
import createUwmEventDetailScreen from './screens/createUwmEventDetailScreen.js';
import createUwmEventResultsScreen from './screens/createUwmEventResultsScreen.js';
import createUwmEventRiskScreen from './screens/createUwmEventRiskScreen.js';
import createUwmEventTimelineScreen from './screens/createUwmEventTimelineScreen.js';

/***
 * Return the screens, bindings and routes of event monitoring for a later manifest composition,
 * which must also declare the database from `createUrbanWaterMonitorDatabase`.
 */
export default function createUwmEventMonitoring(): {
  readonly screens: AppManifest['screens'];
  readonly dataBindings: ComponentDataBindingRegistry;
  readonly routes: AppManifest['navigator']['routes'];
} {
  const features = [
    [UWM_EVENT_ROUTES.timeline, createUwmEventTimelineScreen()],
    [UWM_EVENT_ROUTES.detail, createUwmEventDetailScreen()],
    [UWM_EVENT_ROUTES.risk, createUwmEventRiskScreen()],
    [UWM_EVENT_ROUTES.results, createUwmEventResultsScreen()],
  ] as const;
  return {
    screens: Object.fromEntries(features.map(([, { screen }]) => [screen.id, screen])),
    dataBindings: Object.assign({}, ...features.map(([, { dataBindings }]) => dataBindings)),
    routes: features.map(([path, { screen }]) => ({
      name: screen.id,
      path,
      expoRouterPath: path.slice(1),
      screenId: screen.id,
    })),
  };
}
