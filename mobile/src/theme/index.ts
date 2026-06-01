import { useColorScheme } from 'react-native';
import type { ViewStyle } from 'react-native';

export interface ThemeColors {
  bg: string;
  surface: string;
  card: string;
  outline: string;
  borderSoft: string;
  text: string;
  textSub: string;
  muted: string;
  primary: string;
  highlight: string;
  expense: string;
  income: string;
  warning: string;
  ai: string;
  couple: string;
  onPrimary: string;
  chipBg: string;
}

export interface Theme {
  mode: 'light' | 'dark';
  colors: ThemeColors;
  shadow: (color?: string) => Partial<ViewStyle>;
  toonBorder: (color?: string) => Partial<ViewStyle>;
}

export const lightTheme: Theme = {
  mode: 'light',
  colors: {
    bg:         '#FFFBEE',
    surface:    '#FFF8E1',
    card:       '#FFFFFF',
    outline:    '#1A1A1A',
    borderSoft: '#E0D8C0',
    text:       '#1A1A1A',
    textSub:    '#AA7700',
    muted:      '#999080',
    primary:    '#44CC88',
    highlight:  '#FFD966',
    expense:    '#EE3333',
    income:     '#229955',
    warning:    '#FF9900',
    ai:         '#7C6FF7',
    couple:     '#7C6FF7',
    onPrimary:  '#FFFFFF',
    chipBg:     '#FFFFFF',
  },
  shadow: (color = '#1A1A1A') => ({
    shadowColor: color,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
  }),
  toonBorder: (color = '#1A1A1A') => ({
    borderWidth: 2.5,
    borderColor: color,
  }),
};

export const darkTheme: Theme = {
  mode: 'dark',
  colors: {
    bg:         '#0E0F1A',
    surface:    '#16172A',
    card:       '#1E2035',
    outline:    '#F5C842',
    borderSoft: '#2A2D4A',
    text:       '#F0F0F5',
    textSub:    '#6B6E88',
    muted:      '#6B6E88',
    primary:    '#F5C842',
    highlight:  '#3FEFCF',
    expense:    '#FF6B6B',
    income:     '#F5C842',
    warning:    '#FFB830',
    ai:         '#A78BFA',
    couple:     '#A78BFA',
    onPrimary:  '#0E0F1A',
    chipBg:     '#1E2035',
  },
  shadow: (color = '#F5C842') => ({
    shadowColor: color,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 0,
    elevation: 4,
  }),
  toonBorder: (color = '#F5C842') => ({
    borderWidth: 2,
    borderColor: color,
  }),
};

export function useTheme(): Theme {
  const scheme = useColorScheme();
  return scheme === 'dark' ? darkTheme : lightTheme;
}
