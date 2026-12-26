import type { DataSchema } from '@ankhorage/contracts/data';
import type { DbCollectionDefinition } from '@ankhorage/contracts/db';

/** One persisted entity of the Urban Water Monitor scientific data model. */
export interface UwmEntity {
  readonly collection: DbCollectionDefinition;
  /** Operation prefix, for example `lab_result` for `lab_result.create`. */
  readonly resource: string;
  /** Allowed values per text field. */
  readonly choices: Readonly<Record<string, readonly string[]>>;
  /** Target collection per identifier field. Declared for consumers; not enforced by storage. */
  readonly references: Readonly<Record<string, string>>;
  /** Fields a later update may change. A record with none is append-only. */
  readonly updatable: readonly string[];
  /** Mutually exclusive shapes of which an inserted or updated record must match exactly one. */
  readonly variants: readonly DataSchema[];
  /** Whether the public may see the records once a host policy allows it. */
  readonly published: boolean;
  /** Whether a record may be removed again. */
  readonly removable: boolean;
}
