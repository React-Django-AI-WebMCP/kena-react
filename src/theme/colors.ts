/**
 * Semantic color tokens. Use via Tailwind: text-text-primary, bg-background-primary, etc.
 */
export const colors = {
  text: {
    primary: '#191919',
    secondary: '#525252',
    tertiary: '#737373',
    brand: '#2563eb',
    'alerts-error': '#dc2626',
    danger: '#b91c1c',
  },
  background: {
    primary: '#ffffff',
    secondary: '#f5f5f5',
    tertiary: '#e5e5e5',
    brand: '#eff6ff',
  },
  border: {
    primary: '#e5e5e5',
    secondary: '#d4d4d4',
    tertiary: '#a3a3a3',
  },
  icon: {
    primary: '#525252',
    secondary: '#737373',
  },
  focusRing: {
    primary: '#2563eb',
  },
} as const;
