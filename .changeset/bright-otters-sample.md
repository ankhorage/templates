---
'@ankhorage/templates': minor
---

Add Urban Water Monitor scientific sampling screens, bindings and routes for later composition:
campaign planning, samples, passive samplers, continuous sensor readings, field notes and chain of
custody. Codes can be scanned or typed, and photos and files are uploaded privately through
`projects.uwm.files.upload`. Record `id` and `ingested_at` are now server-generated, so the database
operations reject client values. Sampling tasks gain an optional `method`; sampler deployments and
retrievals gain an optional `calibration` object. `@ankhorage/zora` is raised to `^36.9.2`.
