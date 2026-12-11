import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Alert from '../components/Alert';
import Button from '../components/Button';
import FormField from '../components/FormField';
import PasswordField from '../components/PasswordField';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { MIN_ACCEPTABLE_SCORE, isValidEmail, scorePassword } from '../utils/validation';

function LoginForm({ onDone }) {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '', remember: true });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = {};
    if (!form.email.trim()) found.email = 'Email is required';
    else if (!isValidEmail(form.email)) found.email = 'Please enter a valid email';
    if (!form.password) found.password = 'Password is required';
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    setSubmitError('');
    try {
      await login(form.email, form.password, form.remember);
      onDone('Login successful!');
    } catch (err) {
      setSubmitError(err.status === 401 ? 'Invalid password. Please try again.' : err.message);
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <h1 className="auth-title">Welcome Back</h1>
      <p className="auth-subtitle">Sign in to your account to continue</p>
      <Alert>{submitError}</Alert>
      <FormField label="Email" required type="email" autoComplete="username" value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
      <PasswordField label="Password" autoComplete="current-password" value={form.password}
        onChange={(password) => setForm({ ...form, password })} error={errors.password} />
      <label className="checkbox">
        <input type="checkbox" checked={form.remember} onChange={(e) => setForm({ ...form, remember: e.target.checked })} />
        <span>Remember me</span>
      </label>
      <Button type="submit" block loading={loading}>{loading ? 'Signing in…' : 'Login'}</Button>
    </form>
  );
}

function SignupForm({ onDone }) {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = {};
    if (!form.name.trim()) found.name = 'Full name is required';
    if (!form.email.trim()) found.email = 'Email is required';
    else if (!isValidEmail(form.email)) found.email = 'Please enter a valid email';
    if (!form.password) found.password = 'Password is required';
    else if (scorePassword(form.password) < MIN_ACCEPTABLE_SCORE) found.password = 'Choose a stronger password';
    if (form.confirm !== form.password) found.confirm = 'Passwords do not match';
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    setSubmitError('');
    try {
      await register(form.name, form.email, form.password);
      onDone('Registered successfully!');
    } catch (err) {
      setSubmitError(err.message);
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <h1 className="auth-title">Create Account</h1>
      <p className="auth-subtitle">Start tracking your finances today</p>
      <Alert>{submitError}</Alert>
      <FormField label="Full Name" required type="text" autoComplete="name" value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} />
      <FormField label="Email" required type="email" autoComplete="email" value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
      <PasswordField label="Password" showStrength autoComplete="new-password" value={form.password}
        onChange={(password) => setForm({ ...form, password, confirm: form.confirm })} error={errors.password} />
      <FormField label="Confirm Password" required type="password" autoComplete="new-password" value={form.confirm}
        onChange={(e) => setForm({ ...form, confirm: e.target.value })} error={errors.confirm} />
      <Button type="submit" block loading={loading}>{loading ? 'Creating account…' : 'Sign Up'}</Button>
    </form>
  );
}

/** Login / sign-up screen. `?mode=signup` (or the /register route) opens the sign-up tab. */
export default function Auth({ initialMode }) {
  const { isAuthenticated } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const mode = (initialMode || params.get('mode')) === 'signup' ? 'signup' : 'login';

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  const switchMode = (next) => setParams(next === 'signup' ? { mode: 'signup' } : {}, { replace: true });
  const handleDone = (message) => {
    notify(message, 'success');
    navigate(location.state?.from?.pathname || '/dashboard', { replace: true });
  };

  return (
    <div className="auth-page">
      <div className="auth-bg" aria-hidden="true"><span className="ring r1" /><span className="ring r2" /></div>
      <header className="auth-top">
        <Link className="brand" to="/" aria-label="Back to home">Finance Tracker</Link>
      </header>
      <main className="auth-main">
        <section className="card auth-card">
          <div className="auth-toggle" role="tablist" data-mode={mode}>
            <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'active' : ''} onClick={() => switchMode('login')}>Login</button>
            <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'active' : ''} onClick={() => switchMode('signup')}>Sign Up</button>
          </div>
          {mode === 'login' ? <LoginForm onDone={handleDone} /> : <SignupForm onDone={handleDone} />}
        </section>
      </main>
      <ThemeToggle />
    </div>
  );
}
