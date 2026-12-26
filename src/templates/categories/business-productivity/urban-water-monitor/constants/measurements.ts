/** Reported measurements with unit, reference range and provenance class. */
export const MEASUREMENTS = [
  {
    key: 'ph',
    label: 'pH',
    unit: '',
    min: 6.5,
    max: 8.5,
    range: '6.5 – 8.5',
    source: 'field',
    provenance: 'Field observation',
  },
  {
    key: 'turbidity',
    label: 'Turbidity',
    unit: 'NTU',
    min: 0,
    max: 5,
    range: '< 5.0',
    source: 'sensor',
    provenance: 'Sensor measurement',
  },
  {
    key: 'oxygen',
    label: 'Dissolved Oxygen',
    unit: 'mg/L',
    min: 5,
    max: Number.MAX_SAFE_INTEGER,
    range: '> 5.0',
    source: 'sensor',
    provenance: 'Sensor measurement',
  },
  {
    key: 'nitrate',
    label: 'Nitrate',
    unit: 'mg/L',
    min: 0,
    max: 10,
    range: '< 10.0',
    source: 'laboratory',
    provenance: 'Laboratory result',
  },
] as const;

/** The compact subset shown beside a selected site. */
export const SITE_SUMMARY_MEASUREMENTS = [
  MEASUREMENTS[0],
  MEASUREMENTS[1],
  MEASUREMENTS[3],
] as const;
