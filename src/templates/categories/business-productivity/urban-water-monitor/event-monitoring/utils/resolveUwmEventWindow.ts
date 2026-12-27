import type { UwmContextWindow, UwmEventRecord } from '../types/eventMonitoring.js';

/*** Resolve the context window of an event; an unrecorded end adds no assumed duration. */
export default function resolveUwmEventWindow(
  event: UwmEventRecord,
  window: UwmContextWindow,
): { readonly from: number; readonly to: number } {
  return {
    from: Date.parse(event.started_at) - window.minutesBefore * 60_000,
    to: Date.parse(event.ended_at ?? event.started_at) + window.minutesAfter * 60_000,
  };
}
