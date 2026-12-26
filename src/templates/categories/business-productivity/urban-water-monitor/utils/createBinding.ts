import type { BindingExpression, ComponentDataBinding, EventBinding } from '@ankhorage/contracts';

/*** Describe the bound props and events of one node, keyed for the binding registry. */
export function createBinding(
  componentId: string,
  componentType: string,
  input: {
    readonly props?: Readonly<Record<string, BindingExpression>>;
    readonly events?: Readonly<Record<string, readonly EventBinding[]>>;
  },
): Record<string, ComponentDataBinding> {
  const { props, events } = input;
  return {
    [componentId]: {
      componentId,
      componentType,
      ...(props
        ? {
            props: Object.fromEntries(
              Object.entries(props).map(([name, value]) => [name, { value }]),
            ),
          }
        : {}),
      ...(events ? { events: { ...events } } : {}),
    },
  };
}
