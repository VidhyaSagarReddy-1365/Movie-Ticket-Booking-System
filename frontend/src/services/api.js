import axios from "axios";

/** true when the app should use the in-memory mock backend (src/mocks). */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api",
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});

let authToken = null;
export const setAuthToken = (token) => {
  authToken = token;
};
export const getAuthToken = () => authToken;

api.interceptors.request.use((config) => {
  if (authToken) config.headers.Authorization = `Bearer ${authToken}`;
  return config;
});

/**
 * Turn any API error into a message we can show the user.
 * - backend sent a message -> use it
 * - no response at all     -> the server is down / unreachable
 * - otherwise              -> the fallback text
 */
export function getErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  if (!err?.response) return "Cannot reach the server. Is the backend running?";
  const data = err.response.data;
  if (typeof data === "string" && data.trim()) return data;
  return data?.message || data?.error || fallback;
}

export default api;
