import type { StructureDescriptor, StructureValue } from '@ankhorage/structure';

/*** One visited value position inside a PropBinding draft and the Contracts definition it follows. */
export interface AnkhBindingPosition {
  /*** Set below a state read that no host source covers, so it cannot be changed in place. */
  readonly locked: boolean;
  readonly path: readonly string[];
  readonly value: StructureValue;
  readonly definition?: string | undefined;
  /*** Resolved descriptor of the position; absent where a union value matches several variants. */
  readonly descriptor?: StructureDescriptor;
}
