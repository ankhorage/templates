---
'@ankhorage/templates': minor
---

Card `padding` and `radius` recipe overrides are editable. Their selectable token references come
from the compiled theme through ZORA 33.12.0, so inherited and authored tokens are both offered, and
the reference is persisted rather than its value. Token families without options stay read-only.
`listComponentRecipeDescriptors` accepts the theme to resolve those references against. A persisted
`padding` or `radius` override that names no token of its theme is left unchanged and can be replaced
or removed in the recipe screen; setting such a reference is rejected.
