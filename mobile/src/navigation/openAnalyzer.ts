export function openAnalyzer(navigation: { getParent: () => unknown }): void {
  const parent = navigation.getParent() as { navigate: (name: string) => void } | undefined;
  parent?.navigate('AnalyzerHome');
}
