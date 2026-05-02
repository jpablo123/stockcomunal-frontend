import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import Navbar from './components/Navbar';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import HerramientasVecinoPage from './pages/HerramientasVecinoPage';
import MisPrestamosPage from './pages/MisPrestamosPage';
import AdminPrestamosPage from './pages/AdminPrestamosPage';
import AdminHerramientasPage from './pages/AdminHerramientasPage';
import AdminVecinosPage from './pages/AdminVecinosPage';

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route path="/" element={<PrivateRoute><HerramientasVecinoPage /></PrivateRoute>} />
        <Route path="/mis-prestamos" element={<PrivateRoute><MisPrestamosPage /></PrivateRoute>} />

        <Route path="/admin" element={<PrivateRoute role="ADMIN"><Navigate to="/admin/prestamos" replace /></PrivateRoute>} />
        <Route path="/admin/prestamos" element={<PrivateRoute role="ADMIN"><AdminPrestamosPage /></PrivateRoute>} />
        <Route path="/admin/herramientas" element={<PrivateRoute role="ADMIN"><AdminHerramientasPage /></PrivateRoute>} />
        <Route path="/admin/vecinos" element={<PrivateRoute role="ADMIN"><AdminVecinosPage /></PrivateRoute>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
