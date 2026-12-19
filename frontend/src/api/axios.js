import axios from "axios";
import { API_URL } from "../config";

// Jedna axios instanca za ceo frontend.
// Umesto axios.get("http://localhost:5000/api/trails") piše se samo:
//   import api from "../api/axios";
//   const res = await api.get("/trails");
const api = axios.create({
  baseURL: `${API_URL}/api`,
});

// Javne zahteve možemo poslati bez tokena pomoću skipAuth.
// Backend ga čita u @login_required / @role_required.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token && !config.skipAuth) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const request = error.config;
    const token = localStorage.getItem("token");
    // Pogrešna lozinka na prijavi takođe vraća 401. Tu ostavljamo poruku forme.
    if (error.response?.status === 401 && request?.url !== "/auth/login" &&
        token && request?.headers?.Authorization === "Bearer " + token) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.replace("/login");
    }
    return Promise.reject(error);
  }
);

export default api;
