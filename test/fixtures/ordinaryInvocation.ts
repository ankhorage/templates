import type { BindingInvocation, EventBinding } from '@ankhorage/contracts';

/** Read ordinary capability invocations without interpreting collection targets as one. */
export function ordinaryInvocation(
  target: EventBinding['target'] | undefined,
): BindingInvocation | undefined {
  return target !== undefined && 'capability' in target ? target : undefined;
}
