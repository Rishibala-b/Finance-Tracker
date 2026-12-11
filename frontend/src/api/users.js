import { request } from './client';

export const fetchMe = () => request('/users/me');
