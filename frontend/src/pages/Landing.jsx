import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Footer from '../components/Footer';
import ThemeToggle from '../components/ThemeToggle';
import { useInView } from '../hooks/useInView';

const FEATURES = [
  { icon: '🧾', title: 'Expense tracking', text: 'Record expenses with a category and date. Search by keyword and filter by month, date range or category.' },
  { icon: '💰', title: 'Income & savings', text: 'Log income, review monthly summaries and see savings as total income minus total expenses.' },
  { icon: '🎯', title: 'Monthly budgets', text: 'Set a limit per category and watch progress bars. Get a warning as you near a limit and when you pass it.' },
  { icon: '🔁', title: 'Recurring expenses', text: 'Daily, weekly, monthly or yearly bills are added for you on their due dates, without duplicates.' },
  { icon: '📊', title: 'Charts', text: 'See spending by category and by month for exactly the expenses your filters match.' },
  { icon: '⬇️', title: 'CSV export', text: 'Download your filtered expenses as a CSV file to open in any spreadsheet.' },
];

const STEPS = [
  { title: 'Create your account', text: 'Sign up with your name, email and a password.' },
  { title: 'Add income and expenses', text: 'Enter what comes in and what goes out, or set up recurring entries once.' },
  { title: 'Set budgets and review', text: 'Choose monthly limits and check the dashboard and charts any time.' },
];

function Reveal({ className = '', children }) {
  const [ref, inView] = useInView(0.2);
  return <div ref={ref} className={`reveal ${inView ? 'revealed' : ''} ${className}`}>{children}</div>;
}

/** Scroll progress (0-100) and whether the header should be hidden (scrolling down). */
function useScrollState() {
  const [state, setState] = useState({ progress: 0, hideHeader: false });
  useEffect(() => {
    let last = 0;
    const onScroll = () => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      setState({ progress: max > 0 ? (y / max) * 100 : 0, hideHeader: y > last && y > 100 });
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return state;
}

export default function Landing() {
  const { progress, hideHeader } = useScrollState();

  return (
    <div className="landing">
      <div className="scroll-progress" style={{ width: `${progress}%` }} />
      <div className="blobs" aria-hidden="true"><span className="blob b1" /><span className="blob b2" /><span className="blob b3" /></div>

      <header className={`home-header ${hideHeader ? 'is-hidden' : ''}`}>
        <nav aria-label="Account">
          <Link to="/login">Login</Link>
          <span aria-hidden="true">|</span>
          <Link to="/login?mode=signup">Sign Up</Link>
        </nav>
      </header>

      <section className="hero">
        <div className="hero-inner">
          <p className="hero-kicker">Finance Tracker</p>
          <h1 className="hero-title">Know where your money goes</h1>
          <p className="hero-subtitle">
            A personal finance tracker for expenses, income, budgets and recurring bills, with clear summaries and charts.
          </p>
          <div className="hero-cta">
            <Link to="/login?mode=signup" className="btn btn-primary">Create an Account</Link>
            <Link to="/login" className="btn btn-ghost">Log In</Link>
          </div>
        </div>
      </section>

      <section className="landing-section" aria-labelledby="features-title">
        <h2 id="features-title" className="landing-heading">Everything in one place</h2>
        <div className="feature-grid">
          {FEATURES.map((f) => (
            <Reveal key={f.title} className="card feature-card">
              <div className="feature-icon" aria-hidden="true">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="landing-section" aria-labelledby="how-title">
        <h2 id="how-title" className="landing-heading">How it works</h2>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <Reveal key={s.title} className="card step">
              <span className="step-number" aria-hidden="true">{i + 1}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      <section className="landing-section landing-note" aria-labelledby="privacy-title">
        <h2 id="privacy-title" className="landing-heading">Your data stays yours</h2>
        <p>
          Every account only ever sees its own records. Passwords are stored as hashes and sessions use signed tokens.
          Amounts are stored with exact decimal precision, so totals add up to the paisa.
        </p>
      </section>

      <section className="landing-section landing-cta">
        <h2 className="landing-heading">Ready to get organised?</h2>
        <Link to="/login?mode=signup" className="btn btn-primary">Get Started</Link>
      </section>

      <Footer />
      <ThemeToggle />
    </div>
  );
}
