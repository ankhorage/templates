---
'@ankhorage/templates': minor
---

Present the `/ankh/screens` registry as a screen browser: one card per screen, in a ContentRail from the `md` breakpoint and a Carousel below it. The browser replaces the read-only registry field projection.

`createAnkhAuthoringConfiguration` accepts a new `screenSelection` capability and request context, offered on each card. Cards also offer removal when `mutationCapabilities.screenRemove` and `mutationContext` are supplied.
