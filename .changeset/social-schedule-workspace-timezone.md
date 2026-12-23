---
'@ankhorage/templates': patch
---

Social Media Manager schedules posts with a local date, time, and the selected workspace time zone
instead of treating the chosen wall time as UTC. The Calendar uses the same zone.
Rejected schedules explain the host-declared local time errors, and other failures keep the generic
message. Requires `@ankhorage/runtime` 6.8.0 or newer.
