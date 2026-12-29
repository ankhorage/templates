/** Source-specific form and result projections of the released Projects host operations. */
export interface OfficialSourceOperation {
  readonly source: string;
  readonly operation: string;
  readonly title: string;
  readonly description: string;
  readonly fields: readonly string[];
  readonly fixed?: Readonly<Record<string, number | string>>;
  readonly collection?: string;
  readonly single?: boolean;
  readonly columns: readonly string[];
  readonly details?: readonly string[];
  readonly nested?: { readonly path: string; readonly columns: readonly string[] };
}
