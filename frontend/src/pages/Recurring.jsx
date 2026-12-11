import { useState } from 'react';
import { createRecurring, deleteRecurring, fetchRecurring, updateRecurring } from '../api/recurring';
import Alert from '../components/Alert';
import Button from '../components/Button';
import ConfirmDialog from '../components/ConfirmDialog';
import FormField from '../components/FormField';
import Spinner from '../components/Spinner';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { CATEGORIES } from '../utils/constants';
import { formatCurrency, formatDate, todayKey } from '../utils/format';
import { amountError, toAmount } from '../utils/validation';

const FREQUENCIES = [
  { value: 'DAILY', label: 'Daily' },
  { value: 'WEEKLY', label: 'Weekly' },
  { value: 'MONTHLY', label: 'Monthly' },
  { value: 'YEARLY', label: 'Yearly' },
];
const FREQUENCY_LABEL = Object.fromEntries(FREQUENCIES.map((f) => [f.value, f.label]));
const STATUS_BADGE = { ACTIVE: 'badge-ok', PAUSED: 'badge-warning', ENDED: 'badge-info' };

const emptyForm = () => ({ title: '', description: '', amount: '', category: '', frequency: 'MONTHLY', startDate: todayKey(), endDate: '' });

export default function Recurring() {
  const { notify } = useToast();
  const [refreshKey, setRefreshKey] = useState(0);
  const [editing, setEditing] = useState(null); // the rule being edited, or null when creating
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const rules = useAsync(() => fetchRecurring(), [refreshKey]);

  const setField = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const resetForm = () => {
    setEditing(null);
    setForm(emptyForm());
    setErrors({});
    setSubmitError('');
  };

  const startEdit = (rule) => {
    setEditing(rule);
    setForm({
      title: rule.title, description: rule.description || '', amount: String(rule.amount), category: rule.category,
      frequency: rule.frequency, startDate: rule.startDate, endDate: rule.endDate || '',
    });
    setErrors({});
    setSubmitError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = {};
    if (!form.title.trim()) found.title = 'Title is required';
    const amountMessage = amountError(form.amount);
    if (amountMessage) found.amount = amountMessage;
    if (!form.category) found.category = 'Please select a category';
    if (!form.startDate) found.startDate = 'Start date is required';
    if (form.endDate && form.startDate && form.endDate < form.startDate) found.endDate = 'End date must not be before the start date';
    setErrors(found);
    if (Object.keys(found).length) return;

    const payload = {
      title: form.title.trim(), description: form.description.trim(), amount: toAmount(form.amount),
      category: form.category, frequency: form.frequency, startDate: form.startDate, endDate: form.endDate || null,
    };
    setSaving(true);
    setSubmitError('');
    try {
      if (editing) await updateRecurring(editing.id, payload);
      else await createRecurring(payload);
      notify(editing ? 'Recurring expense updated' : 'Recurring expense created', 'success');
      resetForm();
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (rule) => {
    const next = rule.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    try {
      await updateRecurring(rule.id, {
        title: rule.title, description: rule.description, amount: rule.amount, category: rule.category,
        endDate: rule.endDate, status: next,
      });
      notify(next === 'PAUSED' ? 'Recurring expense paused' : 'Recurring expense resumed', 'success');
      setRefreshKey((k) => k + 1);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteRecurring(pendingDelete.id);
      notify('Recurring expense deleted. Entries it already created were kept.', 'success');
      if (editing && editing.id === pendingDelete.id) resetForm();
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
      <h2 className="page-title">Recurring Expenses</h2>

      <section className="section">
        <div className="section-header"><h3>{editing ? 'Edit recurring expense' : 'New recurring expense'}</h3></div>
        <form className="card form-grid" onSubmit={handleSubmit} noValidate>
          {submitError && <div className="span-all"><Alert>{submitError}</Alert></div>}
          <FormField label="Title" required type="text" placeholder="e.g. Rent" maxLength={255}
            value={form.title} onChange={setField('title')} error={errors.title} />
          <FormField label="Amount (₹)" required type="number" inputMode="decimal" step="0.01" min="0" placeholder="0.00"
            value={form.amount} onChange={setField('amount')} error={errors.amount} />
          <FormField label="Category" required as="select" value={form.category} onChange={setField('category')} error={errors.category}>
            <option value="">Select a category</option>
            {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </FormField>
          <FormField label="Repeats" required as="select" value={form.frequency} onChange={setField('frequency')} disabled={Boolean(editing)}>
            {FREQUENCIES.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
          </FormField>
          <FormField label="Start date" required type="date" value={form.startDate} onChange={setField('startDate')}
            error={errors.startDate} disabled={Boolean(editing)} />
          <FormField label="End date (optional)" type="date" value={form.endDate} min={form.startDate || undefined}
            onChange={setField('endDate')} error={errors.endDate} />
          <div className="span-all">
            <FormField label="Description" type="text" placeholder="Optional" maxLength={255}
              value={form.description} onChange={setField('description')} />
          </div>
          <div className="form-actions span-all">
            {editing && <Button type="button" variant="ghost" onClick={resetForm} disabled={saving}>Cancel</Button>}
            <Button type="submit" loading={saving}>{editing ? 'Save changes' : 'Create'}</Button>
          </div>
          <p className="muted span-all">
            Expenses are added automatically on each due date — a rule that starts today or earlier adds its entries right away.
            {editing ? ' Frequency and start date cannot be changed; delete the rule and create a new one for that.' : ''}
          </p>
        </form>
      </section>

      <section className="section">
        <div className="section-header"><h3>Your recurring expenses</h3></div>
        <div className="card list-card">
          <Alert>{rules.error}</Alert>
          {rules.loading && !rules.data ? <Spinner /> : rules.data && rules.data.length === 0 ? (
            <div className="empty-state">No recurring expenses yet.</div>
          ) : (
            <ul className="expense-list">
              {(rules.data || []).map((r) => (
                <li key={r.id} className="expense-item">
                  <div className="expense-info">
                    <div className="expense-title">
                      {r.title} <span className={`badge ${STATUS_BADGE[r.status]}`}>{r.status.charAt(0) + r.status.slice(1).toLowerCase()}</span>
                    </div>
                    <div className="expense-meta">
                      {r.category} • {FREQUENCY_LABEL[r.frequency]} • from {formatDate(r.startDate)}
                      {r.endDate ? ` to ${formatDate(r.endDate)}` : ''}
                      {r.status === 'ACTIVE' ? ` • next ${formatDate(r.nextRunDate)}` : ''}
                    </div>
                  </div>
                  <div className="expense-amount">{formatCurrency(r.amount)}</div>
                  <div className="expense-actions">
                    {r.status !== 'ENDED' && (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => toggleStatus(r)}>
                        {r.status === 'ACTIVE' ? 'Pause' : 'Resume'}
                      </button>
                    )}
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => startEdit(r)}>Edit</button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setPendingDelete(r)}>Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <ConfirmDialog open={Boolean(pendingDelete)} title="Delete recurring expense?"
        message={pendingDelete ? `“${pendingDelete.title}” will stop generating expenses. Entries already created are kept.` : ''}
        confirmLabel="Delete" loading={deleting} onConfirm={confirmDelete} onCancel={() => setPendingDelete(null)} />
    </div>
  );
}
