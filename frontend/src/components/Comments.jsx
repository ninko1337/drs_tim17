import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import api from "../api/axios";
import { useAuth } from "../context/useAuth";
import "./Comments.css";

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const EMPTY = { title: "", text: "" };

// Komentari na stranici jedne staze: lista + forma za novi komentar.
export default function Comments({ trailId }) {
  const { isAuthenticated, user, role } = useAuth();
  const [comments, setComments] = useState(null);
  const [loadError, setLoadError] = useState("");

  const [form, setForm] = useState(EMPTY);
  const [image, setImage] = useState(null);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const fileInput = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get(`/trails/${trailId}/comments`, { signal: controller.signal, skipAuth: true })
      .then(({ data }) => setComments(data))
      .catch(() => {
        if (!controller.signal.aborted) setLoadError("Učitavanje komentara nije uspelo.");
      });
    return () => controller.abort();
  }, [trailId]);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
    setMessage("");
  }

  function handleImage(e) {
    const file = e.target.files[0] || null;
    setErrors({ ...errors, image: "" });
    if (file && !IMAGE_TYPES.includes(file.type)) {
      setErrors({ ...errors, image: "Dozvoljene su samo PNG, JPEG i WEBP slike." });
      e.target.value = "";
      return;
    }
    if (file && file.size > MAX_IMAGE_BYTES) {
      setErrors({ ...errors, image: "Slika može imati najviše 5 MB." });
      e.target.value = "";
      return;
    }
    setImage(file);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const invalid = {};
    if (!form.title.trim()) invalid.title = "Naslov je obavezan.";
    if (!form.text.trim()) invalid.text = "Tekst komentara je obavezan.";
    setErrors(invalid);
    if (Object.keys(invalid).length) return;

    // multipart/form-data, jer može da ide i slika
    const data = new FormData();
    data.append("title", form.title.trim());
    data.append("text", form.text.trim());
    if (image) data.append("image", image);

    setSending(true);
    try {
      const { data: created } = await api.post(`/trails/${trailId}/comments`, data);
      setComments((list) => [created, ...(list || [])]);
      setForm(EMPTY);
      setImage(null);
      if (fileInput.current) fileInput.current.value = "";
      setMessage("Komentar je objavljen.");
    } catch (err) {
      const body = err.response?.data;
      if (body?.errors) setErrors(body.errors);
      setMessage(body?.message || "Slanje komentara nije uspelo.");
    } finally {
      setSending(false);
    }
  }

  async function handleDelete(comment) {
    if (!window.confirm(`Obrisati komentar „${comment.title}“?`)) return;
    try {
      await api.delete(`/trails/${trailId}/comments/${comment.id}`);
      setComments((list) => list.filter((c) => c.id !== comment.id));
    } catch (err) {
      window.alert(err.response?.data?.message || "Brisanje komentara nije uspelo.");
    }
  }

  return (
    <section className="comments">
      <h2>Komentari{comments ? ` (${comments.length})` : ""}</h2>

      {isAuthenticated ? (
        <form className="comment-form" onSubmit={handleSubmit} noValidate>
          <label htmlFor="comment-title">Naslov</label>
          <input id="comment-title" name="title" value={form.title} onChange={handleChange}
            maxLength={150} aria-invalid={Boolean(errors.title)} />
          {errors.title && <span role="alert">{errors.title}</span>}

          <label htmlFor="comment-text">Komentar</label>
          <textarea id="comment-text" name="text" rows={3} value={form.text} onChange={handleChange}
            maxLength={2000} aria-invalid={Boolean(errors.text)}
            placeholder="Kako je bilo na stazi? Stanje staze, markacija, vreme…" />
          {errors.text && <span role="alert">{errors.text}</span>}

          <label htmlFor="comment-image">Slika sa staze (opciono)</label>
          <input id="comment-image" ref={fileInput} type="file"
            accept="image/png,image/jpeg,image/webp" onChange={handleImage} />
          {errors.image && <span role="alert">{errors.image}</span>}

          <div className="comment-form-actions">
            <button type="submit" disabled={sending}>{sending ? "Šaljem…" : "Objavi komentar"}</button>
            {message && <span className="comment-message">{message}</span>}
          </div>
        </form>
      ) : (
        <p><Link to="/login">Prijavi se</Link> da ostaviš komentar.</p>
      )}

      {loadError && <p role="alert">{loadError}</p>}
      {comments === null && !loadError && <p role="status">Učitavam komentare…</p>}
      {comments && comments.length === 0 && <p className="comments-empty">Još nema komentara. Budi prvi!</p>}

      {comments && comments.length > 0 && (
        <ul className="comment-list">
          {comments.map((c) => (
            <li key={c.id}>
              <Avatar user={c.user} />
              <div className="comment-body">
                <p className="comment-meta">
                  <strong>{c.user.first_name} {c.user.last_name}</strong>
                  {" · "}
                  <time dateTime={c.created_at}>
                    {new Date(c.created_at).toLocaleString("sr-Latn", { dateStyle: "medium", timeStyle: "short" })}
                  </time>
                </p>
                <h3>{c.title}</h3>
                <p className="comment-text">{c.text}</p>
                {c.has_image && (
                  <img className="comment-image" loading="lazy" alt={`Slika uz komentar ${c.title}`}
                    src={api.getUri({ url: `/trails/${trailId}/comments/${c.id}/image` })} />
                )}
                {isAuthenticated && (c.user.id === user.id || role === "ADMIN") && (
                  <button type="button" className="comment-delete" onClick={() => handleDelete(c)}>
                    Obriši
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Avatar({ user }) {
  const [failed, setFailed] = useState(false);
  if (user.has_avatar && !failed) {
    return (
      <img className="comment-avatar" alt="" onError={() => setFailed(true)}
        src={api.getUri({ url: `/users/${user.id}/avatar` })} />
    );
  }
  const initials = `${user.first_name[0] || ""}${user.last_name[0] || ""}`.toUpperCase();
  return <span className="comment-avatar" aria-hidden="true">{initials}</span>;
}
