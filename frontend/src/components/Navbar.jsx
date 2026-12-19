
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

export default function Navbar() {
  const { user, role, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <nav className="navbar">
      <NavLink to="/" className="brand">
        Planinarske staze
      </NavLink>

      <div className="links">
        <NavLink to="/trails">Staze</NavLink>

        {isAuthenticated && role === "AUTOR" && (
          <NavLink to="/trails/new">Nova staza</NavLink>
        )}

        {isAuthenticated && (
          <>
            <NavLink to="/favorites">Omiljene</NavLink>
            <NavLink to="/profile">Profil</NavLink>
          </>
        )}

        {isAuthenticated && role === "ADMIN" && (
          <NavLink to="/admin">Admin</NavLink>
        )}

        {!isAuthenticated ? (
          <>
            <NavLink to="/login">Prijava</NavLink>
            <NavLink to="/register">Registracija</NavLink>
          </>
        ) : (
          <>
            <span>Zdravo, {user?.first_name}!</span>
            <button type="button" onClick={handleLogout}>
              Odjavi se
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
