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

// Mapa adresa -> stranica. Nova stranica = novi <Route>.
// Mateja: kad bude AuthContext, ceo <BrowserRouter> ide unutar <AuthProvider>,
// a zaštićene stranice se umotaju u <ProtectedRoute> (npr. /admin samo za ADMIN).
export default function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />              {/* Mateja */}
          <Route path="/register" element={<Register />} />        {/* Mateja */}
          <Route path="/trails" element={<Trails />} />            {/* Ninko */}
          <Route path="/trails/new" element={<TrailForm />} />     {/* Ninko */}
          <Route path="/trails/:id" element={<TrailDetails />} />  {/* Mateja */}
          <Route path="/trails/:id/edit" element={<TrailForm />} /> {/* Ninko */}
          <Route path="/favorites" element={<Favorites />} />      {/* Mateja */}
          <Route path="/profile" element={<Profile />} />          {/* Stefan */}
          <Route path="/admin" element={<Admin />} />              {/* Stefan */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}
