/** Open the Us (couple mode) tab from nested navigators. */
export function openCoupleMode(navigation: {
  navigate: (name: string, params?: object) => void;
  getParent?: () => { navigate: (name: string, params?: object) => void } | undefined;
}): void {
  try {
    navigation.navigate('Us');
    return;
  } catch {
    // not on tab navigator
  }
  navigation.getParent?.()?.navigate('Tabs', { screen: 'Us' });
}

/** Open settings from Pulse or other tab screens. */
export function openSettings(navigation: {
  getParent?: () => { navigate: (name: string) => void } | undefined;
}): void {
  navigation.getParent?.()?.navigate('Settings');
}
