import { formatCurrency } from '../utils/format';

const STATUS_TEXT = { OK: 'On track', WARNING: 'Nearing limit', EXCEEDED: 'Over budget' };

/** Progress bars for budget progress rows from the API; `actions(item)` can add per-row buttons. */
export default function BudgetProgressList({ items, actions, emptyText = 'No budgets set yet.' }) {
  if (!items || items.length === 0) return <div className="empty-state">{emptyText}</div>;
  return (
    <ul className="budget-list">
      {items.map((b) => {
        const width = Math.min(100, Math.max(0, Number(b.percentUsed))); // display only; server computed the percentage
        return (
          <li key={b.id} className="budget-item">
            <div className="budget-head">
              <strong>{b.category}</strong>
              <span className={`badge badge-${b.status.toLowerCase()}`}>{STATUS_TEXT[b.status]}</span>
            </div>
            <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100}
              aria-valuenow={Math.round(width)} aria-label={`${b.category} budget used`}>
              <div className={`progress-bar progress-${b.status.toLowerCase()}`} style={{ width: `${width}%` }} />
            </div>
            <div className="budget-foot">
              <span>{formatCurrency(b.spent)} of {formatCurrency(b.monthlyLimit)} ({b.percentUsed}%)</span>
              <span className={b.status === 'EXCEEDED' ? 'tone-negative' : 'muted'}>
                {b.status === 'EXCEEDED'
                  ? `${formatCurrency(Math.abs(Number(b.remaining)))} over`
                  : `${formatCurrency(b.remaining)} left`}
              </span>
            </div>
            {actions && <div className="budget-actions">{actions(b)}</div>}
          </li>
        );
      })}
    </ul>
  );
}
