import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Button from './Button';
import Footer from './Footer';
import ThemeToggle from './ThemeToggle';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/income', label: 'Income' },
  { to: '/budgets', label: 'Budgets' },
  { to: '/recurring', label: 'Recurring' },
];

/** Shell for signed-in pages: header with navigation and logout, page content, footer. */
export default function AppLayout() {
  const { name, email, logout } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    notify('Logged out successfully', 'info');
    navigate('/login', { replace: true });
  };

  return (
    <div className="page">
      <header className="app-header">
        <Link className="brand" to="/dashboard">Finance Tracker</Link>
        <nav className="app-nav" aria-label="Main">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? 'active' : undefined)}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="app-header-actions">
          {(name || email) && <span className="user-email" title={email}>{name || email}</span>}
          <Button variant="ghost" onClick={handleLogout}>Logout</Button>
        </div>
      </header>
      <main className="app-main"><Outlet /></main>
      <Footer />
      <ThemeToggle />
    </div>
  );
}
