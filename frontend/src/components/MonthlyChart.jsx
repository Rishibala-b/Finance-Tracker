import { useCallback } from 'react';
import { formatMonth } from '../utils/format';
import ChartCanvas from './ChartCanvas';

/** `data`: [{ month: "yyyy-MM", total }] in chronological order, from /expenses/summary. */
export default function MonthlyChart({ data }) {
  const buildConfig = useCallback((c) => {
    const axis = (title) => ({
      title: { display: true, text: title, color: c.muted },
      ticks: { color: c.muted },
      grid: { color: c.grid },
    });
    return {
      type: 'bar',
      data: {
        labels: data.map((d) => formatMonth(d.month)),
        datasets: [{ label: 'Amount (₹)', data: data.map((d) => Number(d.total)), backgroundColor: c.accent, borderRadius: 6 }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { x: axis('Month'), y: { ...axis('Amount (₹)'), beginAtZero: true } },
        plugins: {
          legend: { display: false },
          title: { display: true, text: 'Monthly Spending Trend', color: c.text, font: { size: 16 } },
        },
      },
    };
  }, [data]);

  return <ChartCanvas buildConfig={buildConfig} label="Bar chart of monthly spending" />;
}
