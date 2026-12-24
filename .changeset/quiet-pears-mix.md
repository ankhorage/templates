---
'@ankhorage/templates': minor
---

Author the shared color model of Contracts 30.2.0 and ZORA 35.0.1.

- Theme authoring edits `ThemeConfig.colors`: definitions with the color picker, generated or manual
  light and dark role mappings, and swatch references with alpha. The `theme-colors` screen also
  shows an existing color configuration.
- Instance color properties are edited and validated against their published `colorDomain`,
  including the status colors of `Timeline` items.
- Component recipe colors accept a role or a swatch reference.
- Pass `theme` to `applyAnkhAuthoringDraftMutation` to accept swatch references in property drafts.
- `updateManifestUiNodeProperty` resolves swatch references against the manifest's active theme.
