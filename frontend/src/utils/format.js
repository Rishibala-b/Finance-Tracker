const currency = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Display only: the server does all money arithmetic and returns exact 2-decimal values. */
export const formatCurrency = (amount) => `₹${currency.format(Number(amount) || 0)}`;

/** Backend dates are "yyyy-MM-dd" (an ISO datetime is tolerated). Returns "yyyy-MM-dd". */
export const toDateKey = (value) => (value ? String(value).slice(0, 10) : '');

/** Parses "yyyy-MM-dd" as a local date so the day never shifts with the time zone. */
export const parseDate = (value) => {
  const [y, m, d] = toDateKey(value).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

export const formatDate = (value) =>
  parseDate(value).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });

const pad = (n) => String(n).padStart(2, '0');

export const todayKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

export const currentMonthKey = () => todayKey().slice(0, 7);

/** "2025-03" -> "Mar 2025" */
export const formatMonth = (key) =>
  new Date(`${key}-01T00:00:00`).toLocaleDateString('en-IN', { year: 'numeric', month: 'short' });
