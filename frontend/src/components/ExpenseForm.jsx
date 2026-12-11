import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CATEGORIES } from '../utils/constants';
import { toDateKey, todayKey } from '../utils/format';
import { toAmount, validateExpense } from '../utils/validation';
import Alert from './Alert';
import Button from './Button';
import FormField from './FormField';

const emptyForm = () => ({ title: '', description: '', amount: '', date: todayKey(), category: '' });

/** Shared by "add" and "edit". `onSubmit` receives the API payload and may throw an ApiError. */
export default function ExpenseForm({ initial, submitLabel, onSubmit }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(() =>
    initial
      ? {
          title: initial.title || '',
          description: initial.description || '',
          amount: String(initial.amount ?? ''),
          date: toDateKey(initial.date) || todayKey(),
          category: initial.category || '',
        }
      : emptyForm(),
  );
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);

  const setField = (name) => (e) => {
    setForm((f) => ({ ...f, [name]: e.target.value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validateExpense(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    setSubmitError('');
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        amount: toAmount(form.amount),
        date: form.date,
        category: form.category,
      });
    } catch (err) {
      setSubmitError(err.message);
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Alert>{submitError}</Alert>
      <FormField label="Title" required type="text" placeholder="Enter expense title" maxLength={255}
        value={form.title} onChange={setField('title')} error={errors.title} autoFocus />
      <FormField label="Description" type="text" placeholder="Enter description (optional)" maxLength={255}
        value={form.description} onChange={setField('description')} />
      <FormField label="Amount (₹)" required type="number" inputMode="decimal" step="0.01" min="0" placeholder="0.00"
        value={form.amount} onChange={setField('amount')} error={errors.amount} />
      <FormField label="Date" required type="date" value={form.date} onChange={setField('date')} error={errors.date} />
      <FormField label="Category" required as="select" value={form.category} onChange={setField('category')} error={errors.category}>
        <option value="">Select a category</option>
        {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
      </FormField>
      <div className="form-actions">
        <Button type="button" variant="ghost" onClick={() => navigate('/dashboard')} disabled={saving}>Cancel</Button>
        <Button type="submit" loading={saving}>{saving ? 'Saving…' : submitLabel}</Button>
      </div>
    </form>
  );
}
