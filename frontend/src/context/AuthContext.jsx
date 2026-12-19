
import { useEffect, useState } from "react";
import axios from "../api/axios";
import { AuthContext } from "./authContextValue";




export function AuthProvider({ children }) {
  const [token, setToken] = useState(
    () => localStorage.getItem("token")
  );

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });

  // Proveri promenu uloge bez ponovne prijave.
  useEffect(() => {
    if (!token || !user) return;
    const controller = new AbortController();

    async function refreshRole() {
      try {
        const { data } = await axios.get("/auth/me", { signal: controller.signal });
        if (controller.signal.aborted || localStorage.getItem("token") !== token) return;
        if (data.id === user.id && data.role !== user.role) {
          const updated = { ...user, role: data.role };
          localStorage.setItem("user", JSON.stringify(updated));
          setUser(updated);
        }
      } catch (error) {
        if (!controller.signal.aborted && error.response?.status !== 401) {
          console.warn("Provera uloge trenutno nije dostupna.");
        }
      }
    }

    refreshRole();
    window.addEventListener("focus", refreshRole);
    const timer = window.setInterval(refreshRole, 60000);
    return () => {
      controller.abort();
      window.removeEventListener("focus", refreshRole);
      window.clearInterval(timer);
    };
  }, [token, user]);

  function login(accessToken, userData) {
    localStorage.setItem("token", accessToken);
    localStorage.setItem("user", JSON.stringify(userData));

    setToken(accessToken);
    setUser(userData);
  }

  async function logout() {
    try {
      if (token) {
        await axios.post(
          "/auth/logout",
          {},
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
      }
    } catch (error) {
      console.error("Greska pri odjavi:", error);
    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      setToken(null);
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        role: user?.role,
        isAuthenticated: Boolean(token && user),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
