import axios from 'axios';

export const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_investiq_dev_only';

// Shared axios instance for all Finnhub API calls.
// The API key is injected per-request via an interceptor so it's read after
// dotenv.config() runs, even in test environments that import this module first.
export const finnhubAxios = axios.create({
  baseURL: 'https://finnhub.io/api/v1',
  timeout: 8000,
});

finnhubAxios?.interceptors?.request.use((config) => {
  config.params = { ...config.params, token: process.env.FINNHUB_API_KEY };
  return config;
});
