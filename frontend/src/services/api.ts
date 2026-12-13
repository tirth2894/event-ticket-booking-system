import axios from 'axios';

export const UNAUTHORIZED_EVENT = 'stagepass:unauthorized';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = String(error?.config?.url ?? '');

    if (
      status === 401 &&
      !requestUrl.includes('/auth/login') &&
      !requestUrl.includes('/auth/register')
    ) {
      localStorage.removeItem('token');
      localStorage.removeItem('stagepass_user');
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
    }

    const message =
      error?.response?.data?.message ||
      error?.message ||
      'An unexpected network error occurred.';

    return Promise.reject(new Error(message));
  },
);
