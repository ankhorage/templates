---
'@ankhorage/templates': minor
---

Color authoring offers the forms a `colorDomain` allows (role, paint, opaque HEX, swatch reference) through ZORA's presentation choices, each with a valid initial value.

Theme mutations, instance property updates and node insertion or moves are now rejected with the new `invalid-color-reference` diagnostic code when they would leave a component swatch reference unresolved in its applicable theme and mode. Nothing is applied or removed automatically, and references that were already invalid do not block unrelated edits.
