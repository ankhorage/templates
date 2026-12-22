---
'@ankhorage/templates': minor
---

Complete the portable Theme authoring mutation contract. Theme projections now emit host context, canonical `themeId` and a ThemeConfig `pathPrefix`; `createManifestThemeMutationInput` turns that request into `applyManifestThemeMutation` input. Theme editing now requires both `mutationCapabilities.theme` and `mutationContext`, and theme identity and recipes stay read-only.
