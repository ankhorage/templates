/** One starting suggestion for the substance registry. It is neither a measurement nor a limit. */
export interface SubstanceSuggestion {
  readonly id: string;
  readonly name: string;
  readonly aliases: string;
  /** Empty when no CAS number is given here. */
  readonly cas_number: string;
  readonly category: string;
  readonly matrices: string;
  /** A possible source to investigate, not an established attribution. */
  readonly source_hypothesis: string;
}

/** Extensible starter list; the persisted registry accepts any further substance and class. */
export const SUBSTANCE_CATALOG: readonly SubstanceSuggestion[] = [
  ['pfoa', 'PFOA', 'Perfluorooctanoic acid', '335-67-1', 'PFAS; PMT', 'Coatings, foams'],
  ['pfos', 'PFOS', 'Perfluorooctanesulfonic acid', '1763-23-1', 'PFAS', 'Firefighting foams'],
  [
    'tfa',
    'Trifluoroacetic acid',
    'TFA',
    '76-05-1',
    'PFAS; PMT; transformation product',
    'Precursor degradation',
  ],
  ['6ppd', '6PPD', 'Tyre antioxidant', '793-24-8', 'tire wear', 'Road runoff'],
  [
    '6ppdq',
    '6PPD-quinone',
    '6PPD-Q',
    '2754428-18-5',
    'tire wear; transformation product',
    'Road runoff',
  ],
  ['dpg', '1,3-Diphenylguanidine', 'DPG', '102-06-7', 'tire wear; PMT', 'Road runoff'],
  ['hmmm', 'Hexa(methoxymethyl)melamine', 'HMMM', '3089-11-0', 'tire wear; PMT', 'Road runoff'],
  [
    'benzotriazole',
    'Benzotriazole',
    '1H-Benzotriazole',
    '95-14-7',
    'biocide or corrosion inhibitor; PMT',
    'Wastewater, road runoff',
  ],
  ['terbutryn', 'Terbutryn', '', '886-50-0', 'biocide', 'Facade runoff'],
  ['diuron', 'Diuron', 'DCMU', '330-54-1', 'biocide; pesticide', 'Facade runoff, land application'],
  [
    'mecoprop',
    'Mecoprop',
    'MCPP',
    '7085-19-0',
    'biocide; pesticide',
    'Root-resistant roofing, land application',
  ],
  [
    'diclofenac',
    'Diclofenac',
    '',
    '15307-86-5',
    'pharmaceutical',
    'Wastewater, combined sewer overflow',
  ],
  [
    'carbamazepine',
    'Carbamazepine',
    '',
    '298-46-4',
    'pharmaceutical',
    'Wastewater, combined sewer overflow',
  ],
  ['copper', 'Copper', 'Cu', '7440-50-8', 'metal', 'Roofs, brake wear'],
  ['zinc', 'Zinc', 'Zn', '7440-66-6', 'metal', 'Galvanised surfaces, tyre wear'],
  [
    'dpc',
    'Desphenyl-chloridazon',
    'Chloridazon metabolite B',
    '6339-19-1',
    'pesticide; transformation product',
    'Agricultural land',
  ],
].map(([id = '', name = '', aliases = '', cas_number = '', category = '', source = '']) => ({
  id,
  name,
  aliases,
  cas_number,
  category,
  matrices: 'water',
  source_hypothesis: source,
}));
