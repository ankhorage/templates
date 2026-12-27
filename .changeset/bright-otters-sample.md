---
'@ankhorage/templates': minor
---

Add Urban Water Monitor scientific sampling screens, bindings and routes for later composition:
campaign planning, samples, passive samplers, continuous sensor readings, field notes and chain of
custody. Codes can be scanned or typed, and photos and files are uploaded privately through
the published
`projects.uwm.files.upload` host operation, which the composing application declares. Record `id` and `ingested_at` are now server-generated, so the database
operations reject client values. Sampling tasks gain an optional `method`; sampler deployments and
retrievals gain an optional `calibration` object. `@ankhorage/contracts`, `@ankhorage/navigator`, `@ankhorage/runtime` and `@ankhorage/zora` are
updated to their current releases.
