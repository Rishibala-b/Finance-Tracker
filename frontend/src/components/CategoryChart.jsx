import { useCallback } from 'react';
import ChartCanvas from './ChartCanvas';

const PALETTE = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#84cc16', '#f97316', '#ec4899', '#64748b'];

/** `data`: [{ category, total }] from /expenses/summary. Numbers are converted for drawing only. */
export default function CategoryChart({ data }) {
  const buildConfig = useCallback((c) => ({
    type: 'doughnut',
    data: {
      labels: data.map((d) => d.category),
      datasets: [{ label: 'Amount (₹)', data: data.map((d) => Number(d.total)), backgroundColor: PALETTE, borderColor: 'transparent' }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { color: c.text, usePointStyle: true, padding: 14 } },
        title: { display: true, text: 'Spending by Category', color: c.text, font: { size: 16 } },
      },
    },
  }), [data]);

  return <ChartCanvas buildConfig={buildConfig} label="Doughnut chart of spending by category" />;
}
