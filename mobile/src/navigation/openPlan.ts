/** Open Plan & budgets on the root tracker stack. */
export function openPlan(navigation: { getParent: () => unknown }): void {
  const parent = navigation.getParent() as { navigate: (name: string) => void } | undefined;
  parent?.navigate('Plan');
}
