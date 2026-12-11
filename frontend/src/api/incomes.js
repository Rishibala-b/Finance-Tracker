import { request } from './client';

export const fetchIncomes = (filters, page, size) => request('/incomes', { params: { ...filters, page, size } });

export const createIncome = (income) => request('/incomes', { method: 'POST', body: income });

export const updateIncome = (id, income) => request(`/incomes/${id}`, { method: 'PUT', body: income });

export const deleteIncome = (id) => request(`/incomes/${id}`, { method: 'DELETE' });
