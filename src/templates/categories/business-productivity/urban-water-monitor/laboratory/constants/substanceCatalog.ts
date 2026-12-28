/** One starting suggestion for the substance registry. It is neither a measurement nor a limit. */
export interface SubstanceSuggestion {
  readonly id: string;
  readonly name: string;
  readonly aliases: string;
  /** Empty when no CAS number is given here. */
  readonly cas_number: string;
  /** Recognized-record source for this starter name/CAS identity mapping. */
  readonly identity_source: string;
  /** A starter taxonomy, not a verified regulatory determination. */
  readonly category: string;
  readonly matrices: string;
  /** A possible source to investigate, not an established attribution. */
  readonly source_hypothesis: string;
}

/** Extensible starter list; the persisted registry accepts any further substance and class. */
export const SUBSTANCE_CATALOG: readonly SubstanceSuggestion[] = [
  [
    'pfoa',
    'PFOA',
    'Perfluorooctanoic acid',
    '335-67-1',
    'https://echa.europa.eu/documents/10162/b54352de-0f2f-454c-bc83-04f191c560b7#page=3',
    'PFAS; PMT candidate',
    'Coatings, foams',
  ],
  [
    'pfos',
    'PFOS',
    'Perfluorooctanesulfonic acid',
    '1763-23-1',
    'https://echa.europa.eu/list-of-substances-subject-to-pops-regulation',
    'PFAS',
    'Firefighting foams',
  ],
  [
    'tfa',
    'Trifluoroacetic acid',
    'TFA',
    '76-05-1',
    'https://echa.europa.eu/substance-information/-/substanceinfo/100.000.846',
    'PFAS; PMT candidate; transformation product',
    'Precursor degradation',
  ],
  [
    '6ppd',
    '6PPD',
    'Tyre antioxidant',
    '793-24-8',
    'https://www.epa.govt.nz/database-search/new-zealand-inventory-of-chemicals-nzioc/view/1CF3CA33-94D6-43F0-8097-67D55AB92016/',
    'tire wear',
    'Road runoff',
  ],
  [
    '6ppdq',
    '6PPD-quinone',
    '6PPD-Q',
    '2754428-18-5',
    'https://www.epa.gov/system/files/documents/2025-12/epa_itrc_6ppd_tr-webinar_12.17.25-combined_508.pdf',
    'tire wear; transformation product',
    'Road runoff',
  ],
  [
    'dpg',
    '1,3-Diphenylguanidine',
    'DPG',
    '102-06-7',
    'https://www.canada.ca/en/environment-climate-change/services/evaluating-existing-substances/screening-assessment-forchallenge-guanidine-nn-diphenyl-diphenylguanidine-chemical-abstracts-service-registr.html',
    'tire wear; PMT candidate',
    'Road runoff',
  ],
  [
    'hmmm',
    'Hexa(methoxymethyl)melamine',
    'HMMM',
    '3089-11-0',
    'https://www.btb.termiumplus.gc.ca/tpv2alpha/alpha-fra.html?i=&index=est&lang=fra&srchtxt=3089-11-0',
    'tire wear; PMT candidate',
    'Road runoff',
  ],
  [
    'benzotriazole',
    'Benzotriazole',
    '1H-Benzotriazole',
    '95-14-7',
    'https://echa.europa.eu/substance-information/-/substanceinfo/100.002.177',
    'biocide or corrosion inhibitor; PMT candidate',
    'Wastewater, road runoff',
  ],
  [
    'terbutryn',
    'Terbutryn',
    '',
    '886-50-0',
    'https://pubchem.ncbi.nlm.nih.gov/compound/Igran',
    'biocide',
    'Facade runoff',
  ],
  [
    'diuron',
    'Diuron',
    'DCMU',
    '330-54-1',
    'https://pubchem.ncbi.nlm.nih.gov/compound/Diuron%20Nortox',
    'biocide; pesticide',
    'Facade runoff, land application',
  ],
  [
    'mecoprop',
    'Mecoprop',
    'MCPP',
    '7085-19-0',
    'https://webbook.nist.gov/cgi/cbook.cgi?ID=C7085190',
    'biocide; pesticide',
    'Root-resistant roofing, land application',
  ],
  [
    'glyphosate',
    'Glyphosate',
    'N-(Phosphonomethyl)glycine',
    '1071-83-6',
    'https://pubchem.ncbi.nlm.nih.gov/compound/Glyphosate',
    'pesticide; herbicide',
    'Agricultural land application',
  ],
  [
    'diclofenac',
    'Diclofenac',
    '',
    '15307-86-5',
    'https://webbook.nist.gov/cgi/cbook.cgi?ID=15307-86-5',
    'pharmaceutical',
    'Wastewater, combined sewer overflow',
  ],
  [
    'carbamazepine',
    'Carbamazepine',
    '',
    '298-46-4',
    'https://webbook.nist.gov/cgi/cbook.cgi?ID=298-46-4',
    'pharmaceutical',
    'Wastewater, combined sewer overflow',
  ],
  [
    'copper',
    'Copper',
    'Cu',
    '7440-50-8',
    'https://pubchem.ncbi.nlm.nih.gov/compound/7440-50-8',
    'metal',
    'Roofs, brake wear',
  ],
  [
    'zinc',
    'Zinc',
    'Zn',
    '7440-66-6',
    'https://webbook.nist.gov/cgi/cbook.cgi?ID=7440-66-6',
    'metal',
    'Galvanised surfaces, tyre wear',
  ],
  [
    'dpc',
    'Desphenyl-chloridazon',
    'Chloridazon metabolite B',
    '6339-19-1',
    'https://rvszoeksysteem.rivm.nl/stof/detail/5495',
    'pesticide; transformation product',
    'Agricultural land',
  ],
].map(
  ([
    id = '',
    name = '',
    aliases = '',
    cas_number = '',
    identity_source = '',
    category = '',
    source = '',
  ]) => ({
    id,
    name,
    aliases,
    cas_number,
    identity_source,
    category,
    matrices: 'water',
    source_hypothesis: source,
  }),
);
