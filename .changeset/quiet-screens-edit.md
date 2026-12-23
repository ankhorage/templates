---
'@ankhorage/templates': minor
---

Complete the screen-detail mutation contract. Screen metadata and requirement projections now emit
`screenId`, `pathPrefix` and the host mutation context, and `createManifestScreenMutationInput` with
`applyManifestScreenMutation` apply those requests through the existing screen operations.

Screen-detail projections are now read-only unless the host supplies both the mutation capability and
`mutationContext`. Screen identity is read-only.
