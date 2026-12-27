import assessUwmEvent from './assessUwmEvent.js';
import compareUwmModelEstimates from './compareUwmModelEstimates.js';
import createUwmEventCandidates from './createUwmEventCandidates.js';
import rankUwmSamplingLocations from './rankUwmSamplingLocations.js';

/***
 * The Urban Water Monitor event rules, for a host to inject as its `UwmEventRules`. They are pure:
 * the host loads the records its caller may see and passes them through.
 */
export const uwmEventRules = Object.freeze({
  assessEvent: assessUwmEvent,
  compareModelEstimates: compareUwmModelEstimates,
  createCandidates: createUwmEventCandidates,
  rankSamplingLocations: rankUwmSamplingLocations,
});
