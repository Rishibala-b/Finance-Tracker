import { download, request } from './client';

/** `filters`: { month, from, to, category, q }; empty values are ignored. */
export const fetchExpenses = (filters, page, size) =>
  request('/expenses', { params: { ...filters, page, size } });

export const fetchExpense = (id) => request(`/expenses/${id}`);

export const fetchExpenseSummary = (filters) => request('/expenses/summary', { params: filters });

export const exportExpensesCsv = (filters) =>
  download('/expenses/export', { params: filters, filename: 'expenses.csv' });

export const createExpense = (expense) => request('/expenses', { method: 'POST', body: expense });

export const updateExpense = (id, expense) => request(`/expenses/${id}`, { method: 'PUT', body: expense });

export const deleteExpense = (id) => request(`/expenses/${id}`, { method: 'DELETE' });
