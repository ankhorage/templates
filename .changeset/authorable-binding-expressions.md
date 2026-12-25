---
'@ankhorage/templates': minor
---

PropBinding drafts can switch between the Contracts binding expression forms through ZORA union
choices, including nested expressions, lifecycle values and literal value types. Capability sources
come from the host's `bindingCapabilities`, and state sources from the new optional
`authoringInputs.stateSources`. A draft keeps a source it already reads but cannot introduce one the
host does not offer. Requires `@ankhorage/zora` 36.1.0.
