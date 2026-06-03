/** Open add expense/income modal on the root tracker stack. */
export function openAddTransaction(navigation: { getParent: () => unknown }): void {
  const parent = navigation.getParent() as { navigate: (name: string) => void } | undefined;
  parent?.navigate('AddExpenseModal');
}
