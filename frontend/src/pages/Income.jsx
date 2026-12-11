import { useEffect, useMemo, useState } from 'react';
import { createIncome, deleteIncome, fetchIncomes, updateIncome } from '../api/incomes';
import { fetchMonthlySummary, fetchOverview } from '../api/summary';
import Alert from '../components/Alert';
import Button from '../components/Button';
import ConfirmDialog from '../components/ConfirmDialog';
import FormField from '../components/FormField';
import Pagination from '../components/Pagination';
import Spinner from '../components/Spinner';
import StatCard from '../components/StatCard';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { formatCurrency, formatDate, formatMonth, todayKey } from '../utils/format';
import { amountError, toAmount } from '../utils/validation';

const PAGE_SIZE = 10;
const emptyForm = () => ({ source: '', description: '', amount: '', date: todayKey() });

export default function Income() {
  const { notify } = useToast();
  const [refreshKey, setRefreshKey] = useState(0);
  const [month, setMonth] = useState('');
  const [searchText, setSearchText] = useState('');
  const keyword = useDebouncedValue(searchText.trim());
  const [page, setPage] = useState(0);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const query = useMemo(() => ({ month, q: keyword }), [month, keyword]);
  const list = useAsync(() => fetchIncomes(query, page, PAGE_SIZE), [query, page, refreshKey]);
  const monthly = useAsync(() => fetchMonthlySummary(12), [refreshKey]);
  const overview = useAsync(() => fetchOverview(), [refreshKey]);

  useEffect(() => setPage(0), [keyword, month]);
  useEffect(() => {
    if (list.data && list.data.content.length === 0 && page > 0) setPage(Math.max(0, list.data.totalPages - 1));
  }, [list.data, page]);

  const setField = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyForm());
    setErrors({});
    setSubmitError('');
  };

  const startEdit = (income) => {
    setEditingId(income.id);
    setForm({ source: income.source, description: income.description || '', amount: String(income.amount), date: income.date });
    setErrors({});
    setSubmitError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = {};
    if (!form.source.trim()) found.source = 'Source is required';
    const amountMessage = amountError(form.amount);
    if (amountMessage) found.amount = amountMessage;
    if (!form.date) found.date = 'Date is required';
    setErrors(found);
    if (Object.keys(found).length) return;

    const payload = { source: form.source.trim(), description: form.description.trim(), amount: toAmount(form.amount), date: form.date };
    setSaving(true);
    setSubmitError('');
    try {
      if (editingId) await updateIncome(editingId, payload);
      else await createIncome(payload);
      notify(editingId ? 'Income updated' : 'Income added', 'success');
      resetForm();
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteIncome(pendingDelete.id);
      notify('Income deleted', 'success');
      if (editingId === pendingDelete.id) resetForm();
      setRefreshKey((k) => k + 1);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  const o = overview.data;
  return (
    <div className="container">
      <h2 className="page-title">Income &amp; Savings</h2>

      <div className="stat-grid">
        <StatCard title="Total Income" value={o ? formatCurrency(o.totalIncome) : '…'} />
        <StatCard title="Total Spent" value={o ? formatCurrency(o.totalExpenses) : '…'} />
        <StatCard title="Savings" value={o ? formatCurrency(o.savings) : '…'}
          tone={o ? (Number(o.savings) < 0 ? 'negative' : 'positive') : undefined} hint="Income minus expenses" />
      </div>

      <section className="section">
        <div className="section-header"><h3>{editingId ? 'Edit income' : 'Add income'}</h3></div>
        <form className="card form-grid" onSubmit={handleSubmit} noValidate>
          {submitError && <div className="span-all"><Alert>{submitError}</Alert></div>}
          <FormField label="Source" required type="text" placeholder="e.g. Salary" maxLength={100}
            value={form.source} onChange={setField('source')} error={errors.source} />
          <FormField label="Amount (₹)" required type="number" inputMode="decimal" step="0.01" min="0" placeholder="0.00"
            value={form.amount} onChange={setField('amount')} error={errors.amount} />
          <FormField label="Date" required type="date" value={form.date} onChange={setField('date')} error={errors.date} />
          <FormField label="Description" type="text" placeholder="Optional" maxLength={255}
            value={form.description} onChange={setField('description')} />
          <div className="form-actions span-all">
            {editingId && <Button type="button" variant="ghost" onClick={resetForm} disabled={saving}>Cancel</Button>}
            <Button type="submit" loading={saving}>{editingId ? 'Save changes' : 'Add income'}</Button>
          </div>
        </form>
      </section>

      <section className="section">
        <div className="section-header"><h3>Monthly summary (last 12 months)</h3></div>
        <div className="card table-card">
          {monthly.error ? <Alert>{monthly.error}</Alert> : !monthly.data ? <Spinner /> : (
            <table className="data-table">
              <thead><tr><th>Month</th><th className="num">Income</th><th className="num">Expenses</th><th className="num">Savings</th></tr></thead>
              <tbody>
                {monthly.data.map((m) => (
                  <tr key={m.month}>
                    <td>{formatMonth(m.month)}</td>
                    <td className="num">{formatCurrency(m.income)}</td>
                    <td className="num">{formatCurrency(m.expenses)}</td>
                    <td className={`num ${Number(m.savings) < 0 ? 'tone-negative' : 'tone-positive'}`}>{formatCurrency(m.savings)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section className="section">
        <div className="section-header"><h3>Income history</h3></div>
        <form className="filters" onSubmit={(e) => e.preventDefault()} aria-label="Income filters">
          <label className="filter filter-search"><span>Search</span>
            <input type="search" placeholder="Source or description" value={searchText} maxLength={100}
              onChange={(e) => setSearchText(e.target.value)} /></label>
          <label className="filter"><span>Month</span>
            <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></label>
          <Button type="button" variant="ghost" disabled={!month && !searchText}
            onClick={() => { setMonth(''); setSearchText(''); }}>Clear</Button>
        </form>
        <div className="card list-card">
          <Alert>{list.error}</Alert>
          {list.loading && !list.data ? <Spinner /> : list.data && list.data.content.length === 0 ? (
            <div className="empty-state">{month || keyword ? 'No income matches these filters.' : 'No income recorded yet.'}</div>
          ) : (
            <ul className="expense-list">
              {(list.data ? list.data.content : []).map((i) => (
                <li key={i.id} className="expense-item">
                  <div className="expense-info">
                    <div className="expense-title">{i.source}</div>
                    <div className="expense-meta">{formatDate(i.date)}{i.description ? ` • ${i.description}` : ''}</div>
                  </div>
                  <div className="expense-amount tone-positive">{formatCurrency(i.amount)}</div>
                  <div className="expense-actions">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => startEdit(i)}>Edit</button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setPendingDelete(i)}>Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {list.data && <Pagination page={list.data.page} totalPages={list.data.totalPages}
            totalElements={list.data.totalElements} onPage={setPage} />}
        </div>
      </section>

      <ConfirmDialog open={Boolean(pendingDelete)} title="Delete income?"
        message={pendingDelete ? `“${pendingDelete.source}” (${formatCurrency(pendingDelete.amount)}) will be permanently removed.` : ''}
        confirmLabel="Delete" loading={deleting} onConfirm={confirmDelete} onCancel={() => setPendingDelete(null)} />
    </div>
  );
}
