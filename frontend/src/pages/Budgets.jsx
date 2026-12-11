import { useState } from 'react';
import { deleteBudget, fetchBudgetProgress, saveBudget } from '../api/budgets';
import Alert from '../components/Alert';
import BudgetProgressList from '../components/BudgetProgressList';
import Button from '../components/Button';
import ConfirmDialog from '../components/ConfirmDialog';
import FormField from '../components/FormField';
import Spinner from '../components/Spinner';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { CATEGORIES } from '../utils/constants';
import { currentMonthKey, formatCurrency, formatMonth } from '../utils/format';
import { amountError, toAmount } from '../utils/validation';

export default function Budgets() {
  const { notify } = useToast();
  const [month, setMonth] = useState(currentMonthKey());
  const [refreshKey, setRefreshKey] = useState(0);
  const [form, setForm] = useState({ category: '', limit: '' });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const progress = useAsync(() => fetchBudgetProgress(month || currentMonthKey()), [month, refreshKey]);
  const alerts = (progress.data || []).filter((b) => b.status !== 'OK');

  const setField = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = {};
    if (!form.category) found.category = 'Please select a category';
    const limitMessage = amountError(form.limit);
    if (limitMessage) found.limit = limitMessage.replace('Amount', 'Limit');
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    setSubmitError('');
    try {
      await saveBudget({ category: form.category, monthlyLimit: toAmount(form.limit) });
      notify(`Budget saved for ${form.category}`, 'success');
      setForm({ category: '', limit: '' });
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
      await deleteBudget(pendingDelete.id);
      notify('Budget removed', 'success');
      setRefreshKey((k) => k + 1);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  return (
    <div className="container">
      <h2 className="page-title">Budgets</h2>

      <section className="section">
        <div className="section-header"><h3>Set a monthly budget</h3></div>
        <form className="card form-grid" onSubmit={handleSubmit} noValidate>
          {submitError && <div className="span-all"><Alert>{submitError}</Alert></div>}
          <FormField label="Category" required as="select" value={form.category} onChange={setField('category')} error={errors.category}>
            <option value="">Select a category</option>
            {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </FormField>
          <FormField label="Monthly limit (₹)" required type="number" inputMode="decimal" step="0.01" min="0" placeholder="0.00"
            value={form.limit} onChange={setField('limit')} error={errors.limit} />
          <div className="form-actions span-all">
            <Button type="submit" loading={saving}>Save budget</Button>
          </div>
          <p className="muted span-all">Setting a budget for a category that already has one replaces its limit. Budgets apply to every month.</p>
        </form>
      </section>

      <section className="section">
        <div className="section-header">
          <h3>Progress · {formatMonth(month || currentMonthKey())}</h3>
          <label className="filter inline-filter"><span>Month</span>
            <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></label>
        </div>
        {alerts.map((b) => (
          <Alert key={b.id} type="warning">
            {b.status === 'EXCEEDED'
              ? `${b.category}: over budget by ${formatCurrency(Math.abs(Number(b.remaining)))}.`
              : `${b.category}: ${b.percentUsed}% of the monthly budget used.`}
          </Alert>
        ))}
        <div className="card">
          <Alert>{progress.error}</Alert>
          {progress.loading && !progress.data ? <Spinner /> : (
            <BudgetProgressList items={progress.data} emptyText="No budgets yet. Add one above."
              actions={(b) => (
                <>
                  <button type="button" className="btn btn-ghost btn-sm"
                    onClick={() => { setForm({ category: b.category, limit: String(b.monthlyLimit) }); setErrors({}); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
                    Edit limit
                  </button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => setPendingDelete(b)}>Delete</button>
                </>
              )} />
          )}
        </div>
      </section>

      <ConfirmDialog open={Boolean(pendingDelete)} title="Delete budget?"
        message={pendingDelete ? `The ${pendingDelete.category} budget will be removed. Your expenses are not affected.` : ''}
        confirmLabel="Delete" loading={deleting} onConfirm={confirmDelete} onCancel={() => setPendingDelete(null)} />
    </div>
  );
}
