---
'@ankhorage/templates': minor
---

Compose `/ankh` property and binding controls for the selected node from published ZORA component metadata, Contracts descriptors and Runtime binding metadata. Hosts supply `authoringInputs` (screen identity, draft state and capability catalogs); drafts are submitted through the existing operation-specific mutation requests. Hosts apply the emitted draft mutations with `applyAnkhAuthoringDraftMutation`, which uses the same descriptors as the controls. The configuration now reports each control in `authoringInputs`.
