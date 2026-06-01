/** Open Monthly summary on the root tracker stack (not a tab). */
export function openSummary(navigation: { getParent: () => unknown }): void {
  const parent = navigation.getParent() as { navigate: (name: string) => void } | undefined;
  parent?.navigate('Summary');
}
