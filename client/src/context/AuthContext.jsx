import { createContext, useContext, useState, useEffect, useCallback } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

/**
 * AuthProvider wraps the whole app so ANY component can read:
 *  - user (logged-in user object, or null)
 *  - loading (true while checking saved token on page refresh)
 *  - login / register / googleLogin / completeProfile / logout / refreshUser
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const saveSession = (token, userData) => {
    if (token) localStorage.setItem("dsa_token", token);
    setUser(userData);
  };

  const clearSession = () => {
    localStorage.removeItem("dsa_token");
    setUser(null);
  };

  // Restore session when the browser refreshes
  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem("dsa_token");
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get("/auth/me");
      setUser(data.user);
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (credentials) => {
    const { data } = await api.post("/auth/login", credentials);
    saveSession(data.token, data.user);
    return data;
  };

  const register = async (payload) => {
    const { data } = await api.post("/auth/register", payload);
    saveSession(data.token, data.user);
    return data;
  };

  const googleLogin = async (credential) => {
    const { data } = await api.post("/auth/google", { credential });
    saveSession(data.token, data.user);
    return data;
  };

  const completeProfile = async (payload) => {
    const { data } = await api.post("/auth/complete-profile", payload);
    saveSession(data.token, data.user);
    return data;
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Clear local session even if request fails
    }
    clearSession();
  };

  const updateUser = (updatedUser) => setUser(updatedUser);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        googleLogin,
        completeProfile,
        logout,
        refreshUser,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};
