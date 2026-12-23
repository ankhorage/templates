---
'@ankhorage/templates': minor
---

Add host-authorized URL media registration and unused media entry removal to the Ankh Media Pool: `registerUrlMediaAsset`, `applyAnkhMediaDraftMutation`, the `mediaDraft` configuration input, and the `templates.manifest.media.url.register` and `templates.manifest.media.remove` capabilities. The media pool stays read-only unless the host supplies the capability and mutation context.
