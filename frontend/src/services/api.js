import axios from "axios";

/** true when the app should use the in-memory mock backend (src/mocks). */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api",
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});

let authToken = null;
let currentUserId = null;
/** Called by AuthContext on login/logout. userId is needed by the real booking endpoints. */
export const setAuthToken = (token, userId = null) => {
  authToken = token;
  currentUserId = token ? userId : null;
};
export const getAuthToken = () => authToken;
export const getCurrentUserId = () => currentUserId;

api.interceptors.request.use((config) => {
  if (authToken) config.headers.Authorization = `Bearer ${authToken}`;
  return config;
});

/**
 * A 401 on a request that carried a token means the session is no longer valid
 * (expired, or the backend restarted with a new signing key): log the user out.
 * A 401 from the login form itself has no token and is just shown as an error.
 */
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.config?.headers?.Authorization) onUnauthorized();
    return Promise.reject(error);
  }
);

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
  // Spring validation errors: {"message":"Validation failed","validationErrors":{"field":"msg"}}
  if (data?.validationErrors) return Object.values(data.validationErrors).join(" ");
  return data?.message || data?.error || fallback;
}

export default api;
