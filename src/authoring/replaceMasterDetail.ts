import type { MasterDetailRelationship, NavigatorNode } from '@ankhorage/contracts/navigator';

/***
 * Set or omit the relationship of the Stack at one route-name path, keeping every other navigator
 * member unchanged.
 */
export function replaceMasterDetail<Node extends NavigatorNode>(
  navigator: Node,
  navigatorPath: readonly string[],
  masterDetail: MasterDetailRelationship | undefined,
): Node {
  const [routeName, ...rest] = navigatorPath;
  if (routeName === undefined) {
    const others = Object.entries(navigator).filter(([key]) => key !== 'masterDetail');
    // Only the optional relationship differs, so the node keeps its own navigator type.
    return {
      ...Object.fromEntries(others),
      ...(masterDetail === undefined ? {} : { masterDetail }),
    } as Node;
  }
  return {
    ...navigator,
    routes: navigator.routes.map((route) =>
      route.name === routeName && route.navigator !== undefined
        ? { ...route, navigator: replaceMasterDetail(route.navigator, rest, masterDetail) }
        : route,
    ),
  };
}
