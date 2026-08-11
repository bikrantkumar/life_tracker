// Shared design tokens. Plain JS object so inline style={{}} blocks across
// components can reference one source instead of redefining these values.
export const theme = {
  color: {
    bg: '#FCFBF8',
    surface: '#FFFFFF',
    text: '#161B29',
    textMuted: '#6B7280',
    textFaint: '#9AA0AE',
    border: '#E7E4DB',
    borderSoft: '#EFEDE5',
    danger: '#D65F5F',
    success: '#3D8361',
    dark: '#161B29'
  },
  font: {
    heading: "'Space Grotesk', sans-serif",
    body: "'Inter', sans-serif",
    mono: "'JetBrains Mono', monospace"
  },
  radius: { sm: 8, md: 12, lg: 16, pill: 999 },
  shadow: {
    card: '0 1px 2px rgba(22,27,41,0.04), 0 1px 12px rgba(22,27,41,0.05)',
    raised: '0 4px 20px rgba(22,27,41,0.08)'
  },
  space: [0, 4, 8, 12, 16, 20, 24, 32, 40]
};
