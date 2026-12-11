import { useEffect, useRef } from 'react';
import {
  ArcElement, BarController, BarElement, CategoryScale, Chart, DoughnutController, Legend, LinearScale, Title, Tooltip,
} from 'chart.js';
import { useTheme } from '../context/ThemeContext';

Chart.register(ArcElement, BarController, BarElement, CategoryScale, DoughnutController, Legend, LinearScale, Title, Tooltip);

/** Theme colours read from CSS variables so charts follow light/dark mode. */
export function chartColors() {
  const css = getComputedStyle(document.documentElement);
  const read = (name) => css.getPropertyValue(name).trim();
  return { text: read('--text'), muted: read('--text-muted'), grid: read('--border'), accent: read('--accent-strong') };
}

/** Thin wrapper that creates a Chart.js chart and rebuilds it when its config or the theme changes. */
export default function ChartCanvas({ buildConfig, label }) {
  const canvasRef = useRef(null);
  const { theme } = useTheme();

  useEffect(() => {
    const chart = new Chart(canvasRef.current, buildConfig(chartColors()));
    return () => chart.destroy();
  }, [buildConfig, theme]);

  return <canvas ref={canvasRef} role="img" aria-label={label} />;
}
