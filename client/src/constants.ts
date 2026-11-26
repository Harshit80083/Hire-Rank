// In production, set VITE_API_URL to the backend URL (e.g. https://hire-rank-api.onrender.com)
const envApiUrl = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '');

export const API_BASE_URL = envApiUrl
  ? envApiUrl
  : window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:3001'
    : window.location.origin;
export const CLIENT_URL = window.location.origin;
