import { Link } from 'react-router-dom';
import { formatCurrency, formatDate } from '../utils/format';

/** Renders one page of expenses exactly in the order the API returned them (newest first). */
export default function ExpenseList({ expenses, onDelete, emptyText = 'No expenses found. Add your first expense!' }) {
  if (expenses.length === 0) {
    return <div className="empty-state">{emptyText}</div>;
  }

  return (
    <ul className="expense-list">
      {expenses.map((e) => (
        <li key={e.id} className="expense-item">
          <div className="expense-info">
            <div className="expense-title">
              {e.title}
              {e.recurringExpenseId && <span className="badge badge-info">Recurring</span>}
            </div>
            <div className="expense-meta">
              {e.category} • {formatDate(e.date)}
              {e.description ? ` • ${e.description}` : ''}
            </div>
          </div>
          <div className="expense-amount">{formatCurrency(e.amount)}</div>
          <div className="expense-actions">
            <Link className="btn btn-ghost btn-sm" to={`/expenses/${e.id}/edit`}>Edit</Link>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => onDelete(e)}>Delete</button>
          </div>
        </li>
      ))}
    </ul>
  );
}
