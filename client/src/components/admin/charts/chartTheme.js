import { useTheme } from '../../../context/ThemeContext';

// Grid / axis / tooltip colours that read well in both themes
export function useChartTheme() {
  const { theme } = useTheme();
  return theme === 'light'
    ? { grid: 'rgba(26,20,16,0.10)', axis: '#8B7D6B', tick: '#5C4D3C', platinum: '#8E9AA6' }
    : { grid: 'rgba(255,255,255,0.06)', axis: '#6b7280', tick: '#A6A6A6', platinum: '#E5E4E2' };
}
