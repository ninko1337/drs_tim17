import { BrowserRouter, Route, Routes } from "react-router-dom";
import "./App.css";
import Navbar from "./components/Navbar";
import Admin from "./pages/Admin";
import Favorites from "./pages/Favorites";
import Home from "./pages/Home";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import Profile from "./pages/Profile";
import Register from "./pages/Register";
import TrailDetails from "./pages/TrailDetails";
import TrailForm from "./pages/TrailForm";
import Trails from "./pages/Trails";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";

// Mapa adresa -> stranica. Nova stranica = novi <Route>.
// Mateja: kad bude AuthContext, ceo <BrowserRouter> ide unutar <AuthProvider>,
// a zaštićene stranice se umotaju u <ProtectedRoute> (npr. /admin samo za ADMIN).
export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />
        <main className="container">
          <Routes>

            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/trails" element={<Trails />} />
            <Route path="/trails/:id" element={<TrailDetails />} />

            {/* Prijavljeni korisnici */}
            <Route element={<ProtectedRoute />}>
              <Route path="/favorites" element={<Favorites />} />
              <Route path="/profile" element={<Profile />} />
            </Route>

            {/* Samo autori */}
            <Route element={<ProtectedRoute allowedRoles={["AUTOR"]} />}>
              <Route path="/trails/new" element={<TrailForm />} />
            </Route>

            {/* Izmena staze */}
            <Route element={<ProtectedRoute allowedRoles={["AUTOR", "ADMIN"]} />}>
              <Route path="/trails/:id/edit" element={<TrailForm />} />
            </Route>

            {/* Samo administratori */}
            <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
              <Route path="/admin" element={<Admin />} />
            </Route>

            <Route path="*" element={<NotFound />} />

          </Routes>
        </main>
      </BrowserRouter>
    </AuthProvider>
  );
}
