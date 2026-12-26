/** Database capabilities of the declared Urban Water Monitor API and its authorized host operations. */
export const UWM_EVENT_OPERATIONS = {
  events: 'api.urban-water-monitor.event.list',
  event: 'api.urban-water-monitor.event.get',
  samples: 'api.urban-water-monitor.sample.list',
  observations: 'api.urban-water-monitor.environmental_observation.list',
  labResults: 'api.urban-water-monitor.lab_result.list',
  estimates: 'api.urban-water-monitor.model_estimate.list',
  locations: 'api.urban-water-monitor.location.list',
  hypotheses: 'api.urban-water-monitor.hypothesis.list',
  reviseHypothesis: 'api.urban-water-monitor.hypothesis.update',
  createHypothesis: 'api.urban-water-monitor.hypothesis.create',
  createEvent: 'api.urban-water-monitor.event.create',
  deriveCandidates: 'api.urban-water-monitor.projects.uwm.events.candidates',
  assessEvidence: 'api.urban-water-monitor.projects.uwm.events.evidence',
  compareMeasurements: 'api.urban-water-monitor.projects.uwm.measurements.compare',
} as const;

/** Result slot of the selected event, shared by the detail, risk and results screens. */
export const UWM_EVENT_SLOT = 'uwmEvents.event';

/** Routes of the event monitoring screens, distinct from the community event routes. */
export const UWM_EVENT_ROUTES = {
  timeline: '/monitoring',
  detail: '/monitoring/event',
  risk: '/monitoring/event/risk',
  results: '/monitoring/event/results',
} as const;
