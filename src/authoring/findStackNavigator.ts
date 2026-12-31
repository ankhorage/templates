import type { NavigatorNode, StackNavigatorNode } from '@ankhorage/contracts/navigator';

/*** Resolve the Stack reached by following route names from the root navigator. */
export function findStackNavigator(
  navigator: NavigatorNode,
  navigatorPath: readonly string[],
): StackNavigatorNode | undefined {
  const [routeName, ...rest] = navigatorPath;
  if (routeName === undefined) return navigator.type === 'stack' ? navigator : undefined;
  const nested = navigator.routes.find(({ name }) => name === routeName)?.navigator;
  return nested === undefined ? undefined : findStackNavigator(nested, rest);
}
