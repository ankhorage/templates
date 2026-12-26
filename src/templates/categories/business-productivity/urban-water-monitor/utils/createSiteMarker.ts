import type { DemoSite } from '../types/demoSite.js';

/*** Project a demo site onto the portable Map marker contract with its registered artwork. */
export function createSiteMarker(site: DemoSite) {
  return {
    id: site.id,
    latitude: site.latitude,
    longitude: site.longitude,
    title: site.name,
    description: site.description,
    appearance: {
      imageUri: { mediaId: `uwm-marker-${site.marker}` },
      selectedImageUri: { mediaId: `uwm-marker-${site.marker}-selected` },
    },
  };
}
