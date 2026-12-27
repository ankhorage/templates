import type { ComponentDataBindingRegistry, ScreenSpec } from '@ankhorage/contracts';

import { SCIENCE_ROUTES } from './constants/sampling.js';
import createCustodyScreen from './screens/createCustodyScreen.js';
import createFieldNoteScreen from './screens/createFieldNoteScreen.js';
import createPlannerScreen from './screens/createPlannerScreen.js';
import createSamplerScreen from './screens/createSamplerScreen.js';
import createSampleScreen from './screens/createSampleScreen.js';
import createSensorScreen from './screens/createSensorScreen.js';
import type { ScienceRoute } from './types/sampling.js';

/***
 * Create the scientific campaign, sampling and custody screens with their bindings and routes. A
 * later composition task merges them into the application manifest together with the database
 * declaration and the host operations they reference; nothing here changes the community workflow.
 */
export default function createScientificSamplingFeature(): {
  readonly screens: Readonly<Record<string, ScreenSpec>>;
  readonly dataBindings: ComponentDataBindingRegistry;
  readonly routes: readonly ScienceRoute[];
} {
  const screens = [
    createPlannerScreen(),
    createSampleScreen(),
    createSamplerScreen(),
    createSensorScreen(),
    createFieldNoteScreen(),
    createCustodyScreen(),
  ];
  return structuredClone({
    screens: Object.fromEntries(screens.map(({ screen }) => [screen.id, screen])),
    dataBindings: Object.fromEntries(screens.flatMap(({ bindings }) => Object.entries(bindings))),
    routes: SCIENCE_ROUTES,
  });
}
