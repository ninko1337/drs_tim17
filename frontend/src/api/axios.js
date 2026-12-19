import axios from "axios";
import { API_URL } from "../config";

// Jedna axios instanca za ceo frontend.
// Umesto axios.get("http://localhost:5000/api/trails") piše se samo:
//   import api from "../api/axios";
//   const res = await api.get("/trails");
const api = axios.create({
  baseURL: `${API_URL}/api`,
});

// Pre SVAKOG zahteva: ako imamo token, dodaj ga u header.
// Backend ga čita u @login_required / @role_required.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Mateja: ovde ide response interceptor koji na 401 briše token
// i vraća korisnika na /login.

export default api;
