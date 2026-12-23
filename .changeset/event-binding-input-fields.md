---
'@ankhorage/templates': minor
---

Author the declared input fields of the selected capability in the canonical event-binding draft.
Runtime `inputFields` metadata narrows `target.input` in the descriptor shared by the authoring
projection and `applyAnkhAuthoringDraftMutation`. String, number and boolean fields are edited as
literals; other types are named as having no typed editor, and existing expressions are kept.
