import { useTheme } from '../../../context/ThemeContext';

// Swiss chart palette: one accent + ink + greys, semantic green/red only where they mean something.
// Values mirror the theme tokens in index.css (SVG attributes can't read CSS variables reliably).
const LIGHT = {
  grid: 'rgba(12,10,9,0.08)', axis: '#A8A29E', tick: '#57534E',
  accent: '#A16207', ink: '#0C0A09', muted: '#A8A29E',
  status: {
    PENDING: '#A16207', CONFIRMED: '#0C0A09', PROCESSING: '#57534E', PACKED: '#8F8983',
    SHIPPED: '#0369A1', DELIVERED: '#15803D', CANCELLED: '#B91C1C', REFUNDED: '#D6D3D1',
  },
  metal: { Gold: '#A16207', Silver: '#8F8983', Platinum: '#44403C', Other: '#D6D3D1' },
};
const DARK = {
  grid: 'rgba(250,250,249,0.08)', axis: '#57534E', tick: '#A8A29E',
  accent: '#D4A12A', ink: '#FAFAF9', muted: '#57534E',
  status: {
    PENDING: '#D4A12A', CONFIRMED: '#FAFAF9', PROCESSING: '#A8A29E', PACKED: '#78716C',
    SHIPPED: '#38BDF8', DELIVERED: '#4ADE80', CANCELLED: '#F87171', REFUNDED: '#44403C',
  },
  metal: { Gold: '#D4A12A', Silver: '#A8A29E', Platinum: '#E7E5E4', Other: '#57534E' },
};

export function useChartTheme() {
  const { theme } = useTheme();
  return theme === 'dark' ? DARK : LIGHT;
}
