import type { ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';

/** One choice of a form select. */
interface LabOption {
  readonly value: string;
  readonly label: string;
}

/** One loaded collection: its list capability resource and the result slot of the screen. */
export interface LabList {
  readonly resource: string;
  readonly slot: string;
  /** Fixed equality filters of the list request, by persisted field. */
  readonly filters?: Readonly<Record<string, string>>;
}

/** One input of a record form; the name is the persisted field it submits. */
export interface LabField {
  readonly name: string;
  readonly label: string;
  /** `provenance` submits its text as the `source` entry of the JSON provenance object. */
  readonly kind?: 'date' | 'number' | 'provenance';
  readonly required?: boolean;
  /** Static choices of a select. */
  readonly options?: readonly LabOption[];
  /** Loaded records offered by a select, identified by `id`. */
  readonly source?: LabList & { readonly labelField: string; readonly valueField?: string };
}

/** Declaration of one form that creates a record through the declared API. */
export interface LabForm {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly resource: string;
  readonly fields: readonly LabField[];
  /** Fixed text values submitted beside the inputs. */
  readonly constants?: Readonly<Record<string, string>>;
  readonly reload: readonly LabList[];
}

/** A screen part with the bindings of its own nodes. */
export interface LabSection {
  readonly node: UiNode;
  readonly bindings: ComponentDataBindingRegistry;
}
