export function openFinancialChat(navigation: { getParent: () => unknown }): void {
  const parent = navigation.getParent() as { navigate: (name: string) => void } | undefined;
  parent?.navigate('FinancialChat');
}
