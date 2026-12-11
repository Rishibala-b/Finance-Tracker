import { request } from './client';

export const fetchOverview = (month) => request('/summary', { params: { month } });

export const fetchMonthlySummary = (months = 12) => request('/summary/monthly', { params: { months } });
