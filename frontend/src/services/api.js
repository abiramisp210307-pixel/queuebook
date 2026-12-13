import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 15000 });

// Attach the login token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('qb_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the token has expired, sign out
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem('qb_token')) {
      localStorage.removeItem('qb_token');
      window.location.assign('/login');
    }
    return Promise.reject(error);
  }
);

export const errorText = (error) => error.response?.data?.message || 'Cannot reach the server. Is the backend running?';
export default api;
