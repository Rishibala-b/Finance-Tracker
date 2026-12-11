import { CATEGORIES } from '../utils/constants';
import Button from './Button';

/**
 * Month, date-range, category and keyword filters.
 * A month and a custom range are mutually exclusive: choosing one clears the other.
 */
export default function ExpenseFilters({ filters, searchText, onSearchText, onChange, onReset }) {
  const hasFilters = Object.values(filters).some(Boolean) || searchText;

  return (
    <form className="filters" onSubmit={(e) => e.preventDefault()} aria-label="Expense filters">
      <label className="filter filter-search">
        <span>Search</span>
        <input type="search" placeholder="Title or description" value={searchText} maxLength={100}
          onChange={(e) => onSearchText(e.target.value)} />
      </label>
      <label className="filter">
        <span>Month</span>
        <input type="month" value={filters.month}
          onChange={(e) => onChange({ month: e.target.value, from: '', to: '' })} />
      </label>
      <label className="filter">
        <span>From</span>
        <input type="date" value={filters.from} max={filters.to || undefined}
          onChange={(e) => onChange({ from: e.target.value, month: '' })} />
      </label>
      <label className="filter">
        <span>To</span>
        <input type="date" value={filters.to} min={filters.from || undefined}
          onChange={(e) => onChange({ to: e.target.value, month: '' })} />
      </label>
      <label className="filter">
        <span>Category</span>
        <select value={filters.category} onChange={(e) => onChange({ category: e.target.value })}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
      </label>
      <Button type="button" variant="ghost" onClick={onReset} disabled={!hasFilters}>Clear</Button>
    </form>
  );
}
