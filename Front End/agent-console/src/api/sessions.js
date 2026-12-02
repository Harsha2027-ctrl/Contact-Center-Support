import api from './axios';

export const startSession = (payload) =>
  api.post('/api/sessions/start', payload);

export const completeSession = (id, data) =>
  api.put(`/api/sessions/${id}/complete`, data);

export const getMySessions = () => api.get('/api/sessions/mine');
export const getAllSessions = () => api.get('/api/sessions');
export const getSessionById = (id) => api.get(`/api/sessions/${id}`);