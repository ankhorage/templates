import type { BindingExpression } from '@ankhorage/contracts';

import type { ScienceAction, ScienceField, ScienceSection } from '../types/scienceWorkflows.js';
import createScienceForm from './createScienceForm.js';
import { readScienceInput as input } from './readScienceInput.js';

const ROLES = ['influent', 'effluent'] as const;
const SAMPLE = { resource: 'sample', result: 'uwmBgi.samples', labelField: 'qr_code' };
const BIOASSAY = { resource: 'bioassay_result', result: 'uwmBgi.bioassays', labelField: 'id' };

/*** Compare documented paired BGI bioassays through the published host operation. */
export default function createBgiEffectSection(): ScienceSection {
  const fields: readonly ScienceField[] = [
    { name: 'bgi.pairId', label: 'Documented BGI pair ID' },
    ...ROLES.flatMap((role): readonly ScienceField[] => [
      { name: `bgi.${role}.sampleId`, label: `${role} source sample`, source: SAMPLE },
      { name: `bgi.${role}.bioassayId`, label: `${role} measured bioassay`, source: BIOASSAY },
      { name: `bgi.${role}.coverageBasis`, label: `${role} coverage basis` },
      { name: `bgi.${role}.flowBasis`, label: `${role} flow basis` },
    ]),
  ];
  const actions: readonly ScienceAction[] = [
    {
      id: 'uwm-bgi-effect-compare',
      label: 'Compare paired bioassay effects',
      operation: 'projects.uwm.effects.bgi.compare',
      result: 'uwmScience.bgi.compared',
      body: input.object({
        influent: pairingInput('influent'),
        effluent: pairingInput('effluent'),
      }),
      required: fields.map(({ name }) => name),
      outputs: [
        { label: 'Effluent minus influent effect', path: 'difference' },
        { label: 'Relative effect difference', path: 'relative_difference' },
        { label: 'Effect unit', path: 'influent.bioassay.unit' },
        { label: 'Influent sample ID', path: 'influent.pairing.sample.id' },
        { label: 'Effluent sample ID', path: 'effluent.pairing.sample.id' },
        { label: 'Influent reported uncertainty', path: 'influent.bioassay.uncertainty' },
        { label: 'Effluent reported uncertainty', path: 'effluent.bioassay.uncertainty' },
        { label: 'Coverage basis', path: 'influent.pairing.coverage_basis' },
        { label: 'Flow basis', path: 'influent.pairing.flow_basis' },
      ],
    },
  ];
  return createScienceForm({
    id: 'uwm-science-bgi',
    title: 'Paired BGI bioassay effects',
    note: 'Select the two visible samples and measured bioassays. Enter the documented coverage and flow basis for each side. The selected sample records supply their actual intervals. The service returns a difference only for comparable accepted quantified effects; a missing result is not zero or removal. This does not establish pollutant removal, efficacy, health or compliance. Last returned results must be recalculated after input changes.',
    fields,
    actions,
  });
}

/*** Pass the selected evidence IDs and separately declared pairing basis to the host. */
function pairingInput(role: 'influent' | 'effluent'): BindingExpression {
  const prefix = `bgi.${role}`;
  return input.object({
    bioassayId: input.text(`${prefix}.bioassayId`),
    sampleId: input.text(`${prefix}.sampleId`),
    pairing: input.object({
      pair_id: input.text('bgi.pairId'),
      role: input.literal(role),
      sample: {
        kind: 'arrayItem',
        operation: 'select',
        index: input.literal(0),
        source: {
          kind: 'filter',
          source: {
            capability: 'api.urban-water-monitor.sample.list',
            result: 'uwmBgi.samples',
            path: 'data',
          },
          rules: [{ path: 'id', value: input.text(`${prefix}.sampleId`) }],
        },
      },
      coverage_basis: input.text(`${prefix}.coverageBasis`),
      flow_basis: input.text(`${prefix}.flowBasis`),
    }),
  });
}
