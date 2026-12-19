import { NavLink } from "react-router-dom";

// Mateja: kad bude AuthContext, linkovi se prikazuju po ulozi
// (npr. "Admin" samo adminu, "Nova staza" samo autoru) i ide dugme za odjavu.
export default function Navbar() {
  return (
    <nav className="navbar">
      <NavLink to="/" className="brand">Planinarske staze</NavLink>
      <div className="links">
        <NavLink to="/trails">Staze</NavLink>
        <NavLink to="/trails/new">Nova staza</NavLink>
        <NavLink to="/favorites">Omiljene</NavLink>
        <NavLink to="/profile">Profil</NavLink>
        <NavLink to="/admin">Admin</NavLink>
        <NavLink to="/login">Prijava</NavLink>
        <NavLink to="/register">Registracija</NavLink>
      </div>
    </nav>
  );
}
