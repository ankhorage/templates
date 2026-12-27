/** API identifier whose list and create capabilities the laboratory screens invoke. */
export const LAB_API = 'api.urban-water-monitor';

/** Published host operations composed into the Urban Water Monitor API by Projects. */
export const LAB_HOST_OPERATIONS = {
  download: `${LAB_API}.projects.uwm.files.download`,
  labImport: `${LAB_API}.projects.uwm.lab.import`,
  upload: `${LAB_API}.projects.uwm.files.upload`,
} as const;

/** Runtime session namespace of the laboratory form drafts and submit states. */
export const LAB_STATE = 'uwmLab';
