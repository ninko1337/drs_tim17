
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

  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    setErrors({ ...errors, [e.target.name]: "" });
    setMessage("");
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");

    const invalid = {};
    for (const [name, value] of Object.entries(form)) {
      if (!value.trim()) invalid[name] = "Popuni ovo polje.";
    }
    if (!invalid.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) {
      invalid.email = "Unesi ispravnu email adresu.";
    }
    if (!invalid.password && Array.from(form.password).length < 8) {
      invalid.password = "Lozinka mora imati najmanje 8 karaktera.";
    }
    if (new TextEncoder().encode(form.password).length > 72) {
      invalid.password = "Lozinka može imati najviše 72 bajta.";
    }
    if (form.date_of_birth > maxBirthDate) {
      invalid.date_of_birth = "Datum rođenja mora biti u prošlosti.";
    }
    setErrors(invalid);
    const firstError = Object.keys(invalid)[0];
    if (firstError) {
      e.currentTarget.elements.namedItem(firstError)?.focus();
      return;
    }

    setLoading(true);

    try {
      await axios.post("/auth/register", form);

      setMessage(
        "Uspešna registracija! Sada možete da se prijavite."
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
      const data = error.response?.data;
      if (data?.field && Object.hasOwn(form, data.field)) {
        setErrors({ [data.field]: data.message });
      } else {
        setMessage(data?.message || "Greška prilikom registracije.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="register-container">
      <h2>Registracija</h2>

      <form className="register-form" noValidate onSubmit={handleSubmit}>
        <div>
          <label htmlFor="first_name">Ime</label>
          <input
            id="first_name"
            aria-invalid={Boolean(errors.first_name)}
            aria-describedby={errors.first_name ? "first_name-error" : undefined}
            name="first_name"
            placeholder="Ime"
            value={form.first_name}
            onChange={handleChange}
            maxLength={50}
            required
          />
          {errors.first_name && <small id="first_name-error" role="alert">{errors.first_name}</small>}
        </div>

        <div>
          <label htmlFor="last_name">Prezime</label>
          <input
            id="last_name"
            aria-invalid={Boolean(errors.last_name)}
            aria-describedby={errors.last_name ? "last_name-error" : undefined}
            name="last_name"
            placeholder="Prezime"
            value={form.last_name}
            onChange={handleChange}
            maxLength={50}
            required
          />
          {errors.last_name && <small id="last_name-error" role="alert">{errors.last_name}</small>}
        </div>

        <div>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
            name="email"
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={handleChange}
            maxLength={120}
            required
          />
          {errors.email && <small id="email-error" role="alert">{errors.email}</small>}
        </div>

        <div>
          <label htmlFor="password">Lozinka</label>
          <input
            id="password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "password-error" : undefined}
            name="password"
            type="password"
            placeholder="Lozinka"
            value={form.password}
            onChange={handleChange}
            minLength={8}
            required
          />
          {errors.password && <small id="password-error" role="alert">{errors.password}</small>}
        </div>

        <div>
          <label htmlFor="date_of_birth">Datum rođenja</label>
          <input
            id="date_of_birth"
            aria-invalid={Boolean(errors.date_of_birth)}
            aria-describedby={errors.date_of_birth ? "date_of_birth-error" : undefined}
            name="date_of_birth"
            type="date"
            value={form.date_of_birth}
            onChange={handleChange}
            max={maxBirthDate}
            required
          />
          {errors.date_of_birth && <small id="date_of_birth-error" role="alert">{errors.date_of_birth}</small>}
        </div>

        <div>
          <label htmlFor="gender">Pol</label>
          <select
            id="gender"
            aria-invalid={Boolean(errors.gender)}
            aria-describedby={errors.gender ? "gender-error" : undefined}
            name="gender"
            value={form.gender}
            onChange={handleChange}
            required
          >
            <option value="">Izaberite pol</option>
            <option value="muski">Muški</option>
            <option value="zenski">Ženski</option>
            <option value="drugo">Drugo</option>
          </select>
          {errors.gender && <small id="gender-error" role="alert">{errors.gender}</small>}
        </div>

        <div>
          <label htmlFor="country">Država</label>
          <input
            id="country"
            aria-invalid={Boolean(errors.country)}
            aria-describedby={errors.country ? "country-error" : undefined}
            name="country"
            placeholder="Država"
            value={form.country}
            onChange={handleChange}
            maxLength={80}
            required
          />
          {errors.country && <small id="country-error" role="alert">{errors.country}</small>}
        </div>

        <div>
          <label htmlFor="street">Ulica</label>
          <input
            id="street"
            aria-invalid={Boolean(errors.street)}
            aria-describedby={errors.street ? "street-error" : undefined}
            name="street"
            placeholder="Ulica"
            value={form.street}
            onChange={handleChange}
            maxLength={120}
            required
          />
          {errors.street && <small id="street-error" role="alert">{errors.street}</small>}
        </div>

        <div>
          <label htmlFor="street_number">Broj</label>
          <input
            id="street_number"
            aria-invalid={Boolean(errors.street_number)}
            aria-describedby={errors.street_number ? "street_number-error" : undefined}
            name="street_number"
            placeholder="Broj"
            value={form.street_number}
            onChange={handleChange}
            maxLength={20}
            required
          />
          {errors.street_number && <small id="street_number-error" role="alert">{errors.street_number}</small>}
        </div>

        <button type="submit" disabled={loading}>
          {loading ? "Registracija..." : "Registruj se"}
        </button>
      </form>

      {message && <p className="register-message">{message}</p>}
    </div>
  );
}
