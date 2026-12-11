import { request } from './client';

export const fetchBudgets = () => request('/budgets');

/** Sets the monthly limit for a category (creates it or updates the existing one). */
export const saveBudget = (budget) => request('/budgets', { method: 'POST', body: budget });

export const deleteBudget = (id) => request(`/budgets/${id}`, { method: 'DELETE' });

export const fetchBudgetProgress = (month) => request('/budgets/progress', { params: { month } });
