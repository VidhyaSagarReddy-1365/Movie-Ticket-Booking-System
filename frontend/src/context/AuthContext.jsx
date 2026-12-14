import { createContext, useContext, useState } from "react";
import { setAuthToken } from "../services/api";

const AuthContext = createContext(null);
const KEY = "moviebook_auth";

function loadAuth() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY));
    if (saved?.token) {
      setAuthToken(saved.token);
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
    setAuthToken(data.token);
    sessionStorage.setItem(KEY, JSON.stringify(data));
    setAuth(data);
  };

  const logout = () => {
    setAuthToken(null);
    sessionStorage.removeItem(KEY);
    setAuth(null);
  };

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

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);