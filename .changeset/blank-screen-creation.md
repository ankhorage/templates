---
'@ankhorage/templates': minor
---

Create blank screens from the `/ankh/screens` authoring configuration. A host that supplies
`screenDraft`, the `screenCreate` mutation capability and a mutation context gets generic ZORA
controls for screen ID, name and root node ID. Draft edits are applied with
`applyAnkhScreenDraftMutation`, and the separate submission carries the exact
`CreateBlankScreenInput` request for the host to apply with `createScreen`. Publishes the
`templates.manifest.screen.create` capability.
