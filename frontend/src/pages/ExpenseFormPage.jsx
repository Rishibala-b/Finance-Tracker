import { Link, useNavigate, useParams } from 'react-router-dom';
import { createExpense, fetchExpense, updateExpense } from '../api/expenses';
import Alert from '../components/Alert';
import ExpenseForm from '../components/ExpenseForm';
import Spinner from '../components/Spinner';
import { useToast } from '../context/ToastContext';
import { useAsync } from '../hooks/useAsync';

/** Add (/expenses/new) or edit (/expenses/:id/edit) an expense. */
export default function ExpenseFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { notify } = useToast();
  const existing = useAsync(() => (isEdit ? fetchExpense(id) : Promise.resolve(null)), [id]);

  const handleSubmit = async (payload) => {
    if (isEdit) await updateExpense(id, payload);
    else await createExpense(payload);
    notify(isEdit ? 'Expense updated successfully!' : 'Expense added successfully!', 'success');
    navigate('/dashboard');
  };

  let body;
  if (existing.loading) body = <Spinner />;
  else if (existing.error) body = <Alert>{existing.error}</Alert>;
  else body = <ExpenseForm initial={existing.data} submitLabel={isEdit ? 'Save Changes' : 'Save Expense'} onSubmit={handleSubmit} />;

  return (
    <div className="container container-narrow">
      <div className="section-header">
        <h2 className="page-title">{isEdit ? 'Edit Expense' : 'Add New Expense'}</h2>
        <Link to="/dashboard" className="btn btn-ghost">← Back to Dashboard</Link>
      </div>
      <div className="card">{body}</div>
    </div>
  );
}
