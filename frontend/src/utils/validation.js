const EMAIL_PATTERN = /^[\w.+-]+@([\w-]+\.)+[A-Za-z]{2,}$/;

export const isValidEmail = (email) => EMAIL_PATTERN.test(email.trim());

/** Rough password strength score from 0 to 100. */
export function scorePassword(pwd) {
  if (!pwd) return 0;
  const seen = {};
  let score = 0;
  for (const ch of pwd) {
    seen[ch] = (seen[ch] || 0) + 1;
    score += 5 / seen[ch];
  }
  const checks = [/\d/, /[a-z]/, /[A-Z]/, /[^\w]/].filter((re) => re.test(pwd)).length
    + (pwd.length >= 8 ? 1 : 0) + (pwd.length >= 12 ? 1 : 0);
  score += (checks - 1) * 10;
  return Math.max(0, Math.min(100, Math.floor(score)));
}

export const MIN_ACCEPTABLE_SCORE = 40;

export function strengthLabel(score) {
  if (score >= 70) return { text: 'Strong', level: 'strong' };
  if (score >= MIN_ACCEPTABLE_SCORE) return { text: 'Medium', level: 'medium' };
  return { text: 'Weak', level: 'weak' };
}

export function generatePassword(length = 14) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%^&*()_+~';
  const values = crypto.getRandomValues(new Uint32Array(length));
  return Array.from(values, (v) => chars[v % chars.length]).join('');
}

// Matches the backend rule: DECIMAL(12,2), i.e. up to 10 digits before and 2 after the decimal point.
const AMOUNT_PATTERN = /^\d{1,10}(\.\d{1,2})?$/;

/** Returns an error message, or '' when the text is a valid positive amount. */
export function amountError(value) {
  const text = String(value ?? '').trim();
  if (!text) return 'Amount is required';
  if (!AMOUNT_PATTERN.test(text)) return 'Enter a valid amount with at most 2 decimals';
  if (Number(text) <= 0) return 'Amount must be greater than zero';
  return '';
}

/** Converts a validated amount string to the number sent to the API (exact for 12 digits or fewer). */
export const toAmount = (value) => Number(String(value).trim());

export function validateExpense({ title, amount, date, category }) {
  const errors = {};
  if (!title.trim()) errors.title = 'Title is required';
  const amountMessage = amountError(amount);
  if (amountMessage) errors.amount = amountMessage;
  if (!date) errors.date = 'Date is required';
  if (!category) errors.category = 'Please select a category';
  return errors;
}
