import type { AppManifest } from '@ankhorage/contracts';

type StackRoutes = AppManifest['navigator']['routes'];
type TabRoutes = NonNullable<StackRoutes[number]['navigator']>['routes'];

/*** Create a headerless native stack whose first route hosts the headless bottom tabs. */
export function createTabbedStackNavigator(
  tabRoutes: TabRoutes,
  stackRoutes: StackRoutes,
): AppManifest['navigator'] {
  return {
    type: 'stack',
    implementation: 'native',
    options: { headerShown: false },
    initialRouteName: '(tabs)',
    routes: [
      {
        name: '(tabs)',
        navigator: {
          type: 'tabs',
          implementation: 'headless',
          presentation: 'bottom',
          initialRouteName: 'home',
          routes: tabRoutes,
        },
      },
      ...stackRoutes,
    ],
  };
}
