import { POLLUTANT_FIELD, POLLUTANTS } from './constants/resultFields.js';
import { SUBSTANCE_CATALOG } from './constants/substanceCatalog.js';
import type { LabList, LabSection } from './types/laboratory.js';
import createLabScreen from './utils/createLabScreen.js';
import createRecordForm from './utils/createRecordForm.js';
import createRecordTable from './utils/createRecordTable.js';

const REFERENCE_VALUES: LabList = { resource: 'reference_value', slot: 'uwmLab.referenceValues' };
const HYPOTHESES: LabList = { resource: 'hypothesis', slot: 'uwmLab.hypotheses' };

/*** Create the substance registry with documented reference values and source hypotheses. */
export default function createPollutantLibraryScreen(): ReturnType<typeof createLabScreen> {
  return createLabScreen({
    id: 'lab-pollutants',
    title: 'Substance library',
    description:
      'No threshold applies by default. A reference value holds only for its stated matrix, jurisdiction and document version.',
    lists: [POLLUTANTS, REFERENCE_VALUES, HYPOTHESES],
    sections: [
      createRecordTable('lab-pollutants-table', POLLUTANTS, [
        'name',
        'aliases',
        'cas_number',
        'category',
        'matrices',
        'default_unit',
      ]),
      createRecordForm({
        id: 'pollutant-form',
        title: 'Register a substance',
        description: 'Separate several aliases, classes or matrices with semicolons.',
        resource: 'pollutant',
        fields: [
          { name: 'name', label: 'Name', required: true },
          { name: 'aliases', label: 'Aliases' },
          { name: 'cas_number', label: 'CAS number' },
          { name: 'category', label: 'Classes' },
          { name: 'matrices', label: 'Matrices' },
          { name: 'default_unit', label: 'Usual unit' },
        ],
        reload: [POLLUTANTS],
      }),
      createCatalogTable(),
      createRecordTable('lab-references-table', REFERENCE_VALUES, [
        'pollutant_id',
        'matrix',
        'value',
        'unit',
        'jurisdiction',
        'document_title',
        'document_version',
        'applicability',
        'document_url',
      ]),
      createRecordForm({
        id: 'reference-form',
        title: 'Document a reference value',
        description: 'Record what a named document states. Nothing is compared automatically.',
        resource: 'reference_value',
        fields: [
          POLLUTANT_FIELD,
          { name: 'matrix', label: 'Matrix', required: true },
          { name: 'jurisdiction', label: 'Jurisdiction', required: true },
          { name: 'document_title', label: 'Document', required: true },
          { name: 'document_version', label: 'Document version', required: true },
          { name: 'applicability', label: 'What it applies to', required: true },
          { name: 'value', label: 'Value', kind: 'number' },
          { name: 'unit', label: 'Unit, required with a value' },
          { name: 'document_url', label: 'Document address' },
        ],
        reload: [REFERENCE_VALUES],
      }),
      createRecordTable('lab-hypotheses-table', HYPOTHESES, [
        'pollutant_id',
        'kind',
        'statement',
        'basis',
        'status',
      ]),
      createRecordForm({
        id: 'hypothesis-form',
        title: 'Add a source hypothesis',
        description: 'A hypothesis is an open question, not an attribution.',
        resource: 'hypothesis',
        constants: { kind: 'source' },
        fields: [
          POLLUTANT_FIELD,
          { name: 'statement', label: 'Suspected source', required: true },
          { name: 'basis', label: 'Basis' },
        ],
        reload: [HYPOTHESES],
      }),
    ],
  });
}

/*** Show the starter suggestions; they are not registry records until someone registers them. */
function createCatalogTable(): LabSection {
  const columns = [
    'name',
    'aliases',
    'cas_number',
    'category',
    'matrices',
    'source_hypothesis',
  ] as const;
  return {
    node: {
      id: 'lab-catalog',
      type: 'Card',
      props: {
        title: 'Starter substances',
        description: 'Suggestions to register, with possible sources to investigate. Not results.',
      },
      children: [
        {
          id: 'lab-catalog-table',
          type: 'DataTable',
          props: {
            rowKey: 'id',
            density: 'compact',
            rows: SUBSTANCE_CATALOG.map((entry) => ({ ...entry })),
            columns: columns.map((field) => ({
              id: field,
              header: field.replaceAll('_', ' '),
              accessor: field,
            })),
          },
        },
      ],
    },
    bindings: {},
  };
}
