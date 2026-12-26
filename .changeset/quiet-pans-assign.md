---
'@ankhorage/templates': minor
---

Assign, change and remove media references on instance media properties such as `Image.source`:
`updateManifestUiNodeProperty` accepts a compatible `{ mediaId }` or `null`, and the authoring
configuration offers one direct `instancePropertyUpdate` action per compatible asset.
`collectMediaAssetUsages` reports references inside data bindings as `kind: 'binding'`, so
`removeMediaAsset` no longer deletes an asset a binding references.
