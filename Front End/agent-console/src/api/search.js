import api from './axios';

export const search = (query, params = {}) =>
  api.get('/api/search', {
    params: {
      query,
      type: params.type || undefined,
      publishedOnly: params.publishedOnly,
      limit: params.limit || 20
    }
  });