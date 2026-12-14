import { createContext, useContext, useEffect, useState } from "react";
import { setAuthToken, setUnauthorizedHandler } from "../services/api";

const AuthContext = createContext(null);
const KEY = "moviebook_auth";

function loadAuth() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY));
    if (saved?.token) {
      setAuthToken(saved.token, saved.userId);
      return saved;
    }
  } catch {
    /* ignore corrupt storage */
  }
  return null;
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(loadAuth);

  const login = (data) => {
    setAuthToken(data.token, data.userId);
    sessionStorage.setItem(KEY, JSON.stringify(data));
    setAuth(data);
  };

  const logout = () => {
    setAuthToken(null);
    sessionStorage.removeItem(KEY);
    setAuth(null);
  };

  // If the backend rejects our token, drop the session; protected pages then redirect to /login.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAuthToken(null);
      sessionStorage.removeItem(KEY);
      setAuth(null);
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user: auth,
        isLoggedIn: !!auth,
        isAdmin: auth?.role === "ADMIN",
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);