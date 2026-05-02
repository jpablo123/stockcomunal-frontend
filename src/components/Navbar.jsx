import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  if (!token) return null;

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <nav className="navbar">
      <span className="navbar-brand">StockComunal</span>
      <div className="navbar-links">
        {role === 'ADMIN' ? (
          <>
            <Link to="/admin/prestamos">Prestamos</Link>
            <Link to="/admin/herramientas">Herramientas</Link>
            <Link to="/admin/vecinos">Vecinos</Link>
          </>
        ) : (
          <>
            <Link to="/">Herramientas</Link>
            <Link to="/mis-prestamos">Mis Prestamos</Link>
          </>
        )}
        <button onClick={handleLogout}>Salir</button>
      </div>
    </nav>
  );
}
