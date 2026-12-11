import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchBudgetProgress } from '../api/budgets';
import { deleteExpense, exportExpensesCsv, fetchExpenses, fetchExpenseSummary } from '../api/expenses';
import { fetchOverview } from '../api/summary';
import Alert from '../components/Alert';
import BudgetProgressList from '../components/BudgetProgressList';
import Button from '../components/Button';
import CategoryChart from '../components/CategoryChart';
import ConfirmDialog from '../components/ConfirmDialog';
import ExpenseFilters from '../components/ExpenseFilters';
import ExpenseList from '../components/ExpenseList';
import MonthlyChart from '../components/MonthlyChart';
import Pagination from '../components/Pagination';
import Spinner from '../components/Spinner';
import StatCard from '../components/StatCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { currentMonthKey, formatCurrency, formatMonth } from '../utils/format';

const PAGE_SIZE = 10;
const EMPTY_FILTERS = { month: '', from: '', to: '', category: '' };

export default function Dashboard() {
  const { name } = useAuth();
  const { notify } = useToast();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [searchText, setSearchText] = useState('');
  const keyword = useDebouncedValue(searchText.trim());
  const [page, setPage] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  // One stable object describing every active filter; sent to the list, summary and export endpoints.
  const query = useMemo(() => ({ ...filters, q: keyword }), [filters, keyword]);
  const budgetMonth = filters.month || currentMonthKey();

  const list = useAsync(() => fetchExpenses(query, page, PAGE_SIZE), [query, page, refreshKey]);
  const summary = useAsync(() => fetchExpenseSummary(query), [query, refreshKey]);
  const overview = useAsync(() => fetchOverview(), [refreshKey]);
  const budgets = useAsync(() => fetchBudgetProgress(budgetMonth), [budgetMonth, refreshKey]);

  useEffect(() => setPage(0), [keyword]);

  // If the last item of the last page was deleted, step back to the previous page.
  useEffect(() => {
    if (list.data && list.data.content.length === 0 && page > 0) {
      setPage(Math.max(0, list.data.totalPages - 1));
    }
  }, [list.data, page]);

  const changeFilters = (patch) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(0);
  };

  const resetFilters = () => {
    setFilters(EMPTY_FILTERS);
    setSearchText('');
    setPage(0);
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteExpense(pendingDelete.id);
      notify('Expense deleted successfully!', 'success');
      setRefreshKey((k) => k + 1);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportExpensesCsv(query);
      notify('Expenses exported as CSV', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setExporting(false);
    }
  };

  const o = overview.data;
  const s = summary.data;
  const filtersActive = Object.values(filters).some(Boolean) || Boolean(keyword);
  const alerts = (budgets.data || []).filter((b) => b.status !== 'OK');
  const loadError = list.error || summary.error || overview.error;

  return (
    <div className="container">
      <h2 className="page-title">{name ? `Welcome back, ${name}` : 'Dashboard'}</h2>
      <Alert action={<Button variant="ghost" size="sm" onClick={() => setRefreshKey((k) => k + 1)}>Retry</Button>}>
        {loadError}
      </Alert>

      <div className="stat-grid">
        <StatCard title="Total Income" value={o ? formatCurrency(o.totalIncome) : '…'} />
        <StatCard title="Total Spent" value={o ? formatCurrency(o.totalExpenses) : '…'} />
        <StatCard title="Savings" value={o ? formatCurrency(o.savings) : '…'}
          tone={o ? (Number(o.savings) < 0 ? 'negative' : 'positive') : undefined}
          hint="Income minus expenses" />
        <StatCard title="Spent This Month" value={o ? formatCurrency(o.monthExpenses) : '…'}
          hint={o ? formatMonth(o.month) : undefined} />
      </div>

      <section className="section">
        <div className="section-header">
          <h3>Budgets · {formatMonth(budgetMonth)}</h3>
          <Link to="/budgets" className="btn btn-ghost btn-sm">Manage budgets</Link>
        </div>
        {alerts.map((b) => (
          <Alert key={b.id} type="warning">
            {b.status === 'EXCEEDED'
              ? `${b.category}: over budget by ${formatCurrency(Math.abs(Number(b.remaining)))}.`
              : `${b.category}: ${b.percentUsed}% of the monthly budget used.`}
          </Alert>
        ))}
        <div className="card">
          {budgets.error ? <Alert>{budgets.error}</Alert> : (
            <BudgetProgressList items={budgets.data} emptyText="No budgets yet. Set a monthly budget to track spending." />
          )}
        </div>
      </section>

      <section className="section">
        <div className="section-header">
          <h3>Expenses</h3>
          <div className="section-actions">
            <Button variant="ghost" onClick={handleExport} loading={exporting}>Export CSV</Button>
            <Button variant="ghost" onClick={() => setRefreshKey((k) => k + 1)} disabled={list.loading}>Refresh</Button>
            <Link to="/expenses/new" className="btn btn-primary">Add New Expense</Link>
          </div>
        </div>

        <ExpenseFilters filters={filters} searchText={searchText} onSearchText={setSearchText}
          onChange={changeFilters} onReset={resetFilters} />

        {s && (
          <p className="result-summary" aria-live="polite">
            {s.count} {s.count === 1 ? 'expense' : 'expenses'}{filtersActive ? ' match your filters' : ''} · {formatCurrency(s.total)} total
          </p>
        )}

        {s && s.count > 0 && (
          <div className="chart-grid">
            <div className="card chart-card"><CategoryChart data={s.byCategory} /></div>
            <div className="card chart-card"><MonthlyChart data={s.byMonth} /></div>
          </div>
        )}

        <div className="card list-card">
          {list.loading && !list.data ? <Spinner label="Loading expenses…" /> : (
            <ExpenseList
              expenses={list.data ? list.data.content : []}
              onDelete={setPendingDelete}
              emptyText={filtersActive ? 'No expenses match these filters.' : 'No expenses found. Add your first expense!'}
            />
          )}
          {list.data && (
            <Pagination page={list.data.page} totalPages={list.data.totalPages}
              totalElements={list.data.totalElements} onPage={setPage} />
          )}
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete expense?"
        message={pendingDelete ? `“${pendingDelete.title}” will be permanently removed.` : ''}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
