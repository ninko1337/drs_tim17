
import { useState } from "react";
import axios from "../api/axios";
import "../Register.css";

// Maksimalni dozvoljeni datum rodjenja je juce
const yesterday = new Date();
yesterday.setDate(yesterday.getDate() - 1);

const maxBirthDate = [
  yesterday.getFullYear(),
  String(yesterday.getMonth() + 1).padStart(2, "0"),
  String(yesterday.getDate()).padStart(2, "0"),
].join("-");

export default function Register() {
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    date_of_birth: "",
    gender: "",
    country: "",
    street: "",
    street_number: "",
  });

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");

    if (form.password.length < 8) {
      setMessage("Lozinka mora imati najmanje 8 karaktera.");
      return;
    }

    if (form.date_of_birth > maxBirthDate) {
      setMessage("Datum rodjenja mora biti u proslosti.");
      return;
    }

    setLoading(true);

    try {
      await axios.post("/auth/register", form);

      setMessage(
        "Uspesna registracija! Sada mozete da se prijavite."
      );

      setForm({
        first_name: "",
        last_name: "",
        email: "",
        password: "",
        date_of_birth: "",
        gender: "",
        country: "",
        street: "",
        street_number: "",
      });
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        "Greska prilikom registracije."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="register-container">
      <h2>Registracija</h2>

      <form className="register-form" onSubmit={handleSubmit}>
        <input
          name="first_name"
          placeholder="Ime"
          value={form.first_name}
          onChange={handleChange}
          maxLength={50}
          required
        />

        <input
          name="last_name"
          placeholder="Prezime"
          value={form.last_name}
          onChange={handleChange}
          maxLength={50}
          required
        />

        <input
          name="email"
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={handleChange}
          maxLength={120}
          required
        />

        <input
          name="password"
          type="password"
          placeholder="Lozinka"
          value={form.password}
          onChange={handleChange}
          minLength={8}
          required
        />

        <label>Datum rodjenja:</label>
        <input
          name="date_of_birth"
          type="date"
          value={form.date_of_birth}
          onChange={handleChange}
          max={maxBirthDate}
          required
        />

        <select
          name="gender"
          value={form.gender}
          onChange={handleChange}
          required
        >
          <option value="">Izaberite pol</option>
          <option value="muski">Muski</option>
          <option value="zenski">Zenski</option>
          <option value="drugo">Drugo</option>
        </select>

        <input
          name="country"
          placeholder="Drzava"
          value={form.country}
          onChange={handleChange}
          maxLength={80}
          required
        />

        <input
          name="street"
          placeholder="Ulica"
          value={form.street}
          onChange={handleChange}
          maxLength={120}
          required
        />

        <input
          name="street_number"
          placeholder="Broj"
          value={form.street_number}
          onChange={handleChange}
          maxLength={20}
          required
        />

        <button type="submit" disabled={loading}>
          {loading ? "Registracija..." : "Registruj se"}
        </button>
      </form>

      {message && <p className="register-message">{message}</p>}
    </div>
  );
}
