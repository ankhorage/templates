import type { ScreenRequirements } from '@ankhorage/contracts';

/*** Make both requirement families explicit so each member stays editable while a family is empty. */
export function materializeScreenRequirements(
  requirements: ScreenRequirements | undefined,
): Required<ScreenRequirements> {
  return {
    capabilities: requirements?.capabilities ?? {},
    permissions: requirements?.permissions ?? {},
  };
}
