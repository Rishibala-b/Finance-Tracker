import { request } from './client';

export const fetchRecurring = () => request('/recurring');

export const createRecurring = (rule) => request('/recurring', { method: 'POST', body: rule });

export const updateRecurring = (id, rule) => request(`/recurring/${id}`, { method: 'PUT', body: rule });

export const deleteRecurring = (id) => request(`/recurring/${id}`, { method: 'DELETE' });
