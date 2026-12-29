import { DEFAULT_AUTH_FLOW, type ComponentDataBindingRegistry } from '@ankhorage/contracts';

/*** Sign out through the Auth capability, then return to the sign-in route once it succeeded. */
export default function createAcquisitionSignOutBinding(
  componentId: string,
): ComponentDataBindingRegistry[string] {
  const result = `${componentId}.result`;
  return {
    componentId,
    componentType: 'Button',
    events: {
      press: [
        { target: { capability: 'auth.signOut', result } },
        {
          target: {
            capability: 'navigator.navigate',
            input: { route: { kind: 'literal', value: `/${DEFAULT_AUTH_FLOW.signInRoute}` } },
          },
          when: { source: { capability: 'auth.signOut', result }, operator: 'exists' },
        },
      ],
    },
  };
}
