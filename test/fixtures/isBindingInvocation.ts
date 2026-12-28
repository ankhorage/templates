import type { BindingInvocation, EventBinding } from '@ankhorage/contracts';

/** Identify event targets that invoke one capability instead of iterating a collection. */
export const isBindingInvocation = (
  target: EventBinding['target'],
): target is BindingInvocation => 'capability' in target;

/** Identify event bindings that dispatch one capability instead of a collection write. */
export const isBindingInvocationEvent = (
  event: EventBinding,
): event is EventBinding & { readonly target: BindingInvocation } => isBindingInvocation(event.target);
