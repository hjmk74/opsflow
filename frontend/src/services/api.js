import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
});

let refreshPromise = null;

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('opsflow_access');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const requestUrl = originalRequest?.url || '';
    const isAuthEndpoint = ['/auth/login', '/auth/refresh', '/auth/logout'].some((path) =>
      requestUrl.includes(path),
    );

    if (status !== 401 || !originalRequest || originalRequest._retry || isAuthEndpoint) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      if (!refreshPromise) {
        refreshPromise = api
          .post('/auth/refresh')
          .then(({ data }) => {
            const nextToken = data?.data?.accessToken;
            if (!nextToken) throw new Error('Refresh response did not include an access token');
            sessionStorage.setItem('opsflow_access', nextToken);
            return nextToken;
          })
          .catch((refreshError) => {
            sessionStorage.removeItem('opsflow_access');
            throw refreshError;
          })
          .finally(() => {
            refreshPromise = null;
          });
      }

      const nextToken = await refreshPromise;
      originalRequest.headers = originalRequest.headers || {};
      originalRequest.headers.Authorization = `Bearer ${nextToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      sessionStorage.removeItem('opsflow_access');
      return Promise.reject(refreshError);
    }
  },
);

export default api;
