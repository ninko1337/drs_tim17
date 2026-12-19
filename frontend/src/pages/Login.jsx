
import { useState } from "react";
import axios from "../api/axios";
import { useAuth } from "../context/useAuth";
import "../Login.css";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const response = await axios.post("/auth/login", {
        email,
        password,
      });

      // AuthContext cuva token i podatke korisnika
      login(response.data.access_token, response.data.user);

      setMessage("Uspesno ste se prijavili!");
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        "Greska prilikom prijave."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-container">
      <h2>Prijava</h2>

      <form className="login-form" onSubmit={handleSubmit}>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder="Lozinka"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <button type="submit" disabled={loading}>
          {loading ? "Prijavljivanje..." : "Prijavi se"}
        </button>
      </form>

      {message && <p className="login-message">{message}</p>}
    </div>
  );
}
