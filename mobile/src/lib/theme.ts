import { useColorScheme } from 'react-native';

export interface Theme {
  dark: boolean;
  bg: string;
  card: string;
  soft: string;
  border: string;
  text: string;
  muted: string;
  faint: string;
  brand: string;
  brandDark: string;
  brandSoft: string;
  onBrand: string;
  danger: string;
  success: string;
  warning: string;
}

const light: Theme = {
  dark: false,
  bg: '#ffffff',
  card: '#ffffff',
  soft: '#f8fafc',
  border: '#e2e8f0',
  text: '#0f172a',
  muted: '#64748b',
  faint: '#94a3b8',
  brand: '#0891b2',
  brandDark: '#0e7490',
  brandSoft: '#ecfeff',
  onBrand: '#ffffff',
  danger: '#dc2626',
  success: '#059669',
  warning: '#d97706',
};

const dark: Theme = {
  dark: true,
  bg: '#020617',
  card: '#0f172a',
  soft: '#0b1220',
  border: '#1e293b',
  text: '#e2e8f0',
  muted: '#94a3b8',
  faint: '#64748b',
  brand: '#22d3ee',
  brandDark: '#06b6d4',
  brandSoft: 'rgba(8,145,178,0.18)',
  onBrand: '#042f2e',
  danger: '#f87171',
  success: '#34d399',
  warning: '#fbbf24',
};

export function useTheme(): Theme {
  const scheme = useColorScheme();
  return scheme === 'dark' ? dark : light;
}

export const statusColor = (status: string, theme: Theme) =>
  status === 'published' ? theme.success : status === 'draft' ? theme.warning : theme.muted;
