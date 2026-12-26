import type { BindingExpression, EventBinding, UiNode } from '@ankhorage/contracts';

/** A button rendered on every card of a record list. */
interface UwmRecordAction {
  readonly id: string;
  readonly label: string;
  readonly events: readonly EventBinding[];
}

/** One loaded collection shown as cards; expressions read the card's record as `context.record`. */
export interface UwmRecordList {
  readonly id: string;
  readonly capability: `${string}.${string}`;
  readonly result: string;
  readonly empty: string;
  readonly title: BindingExpression;
  readonly eyebrow: BindingExpression;
  readonly description: BindingExpression;
  readonly actions?: readonly UwmRecordAction[];
  /** Replaces the default `data` rows of the result, for lists nested inside another response. */
  readonly source?: BindingExpression;
  /** Nodes repeated below each card. */
  readonly children?: readonly UiNode[];
}
