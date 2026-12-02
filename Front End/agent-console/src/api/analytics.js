import api from './axios';

export const getTreeAnalytics = (treeId, days) =>
  api.get(`/api/analytics/tree/${treeId}`, { params: days ? { days } : {} });

export const getOverviewAnalytics = (days) =>
  api.get('/api/analytics/overview', { params: days ? { days } : {} });