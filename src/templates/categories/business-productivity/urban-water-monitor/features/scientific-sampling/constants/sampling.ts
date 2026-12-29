import type { ScienceRoute } from '../types/sampling.js';

/** Runtime state namespace owned by the scientific sampling feature. */
export const STATE_NAMESPACE = 'uwmSampling';

/** Capability prefix of the declared Urban Water Monitor REST operations. */
export const API_PREFIX = 'api.urban-water-monitor';

/** Routes of the six scientific screens, exported for later composition. */
export const SCIENCE_ROUTES: readonly ScienceRoute[] = [
  {
    name: 'science-planner',
    path: '/science',
    expoRouterPath: 'science',
    label: 'Planner',
    screenId: 'uwm-science-planner',
  },
  {
    name: 'science-samples',
    path: '/science/samples',
    expoRouterPath: 'science/samples',
    label: 'Samples',
    screenId: 'uwm-science-samples',
  },
  {
    name: 'science-passive',
    path: '/science/passive-samplers',
    expoRouterPath: 'science/passive-samplers',
    label: 'Passive samplers',
    screenId: 'uwm-science-passive',
  },
  {
    name: 'science-sensors',
    path: '/science/sensors',
    expoRouterPath: 'science/sensors',
    label: 'Sensors',
    screenId: 'uwm-science-sensors',
  },
  {
    name: 'science-field-notes',
    path: '/science/field-notes',
    expoRouterPath: 'science/field-notes',
    label: 'Field notes',
    screenId: 'uwm-science-field-notes',
  },
  {
    name: 'science-custody',
    path: '/science/custody',
    expoRouterPath: 'science/custody',
    label: 'Custody',
    screenId: 'uwm-science-custody',
  },
];
