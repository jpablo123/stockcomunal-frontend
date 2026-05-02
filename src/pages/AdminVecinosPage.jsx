import { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../hooks/useConfirm';
import '../styles/herramientas.css';

export default function AdminVecinosPage() {
  const api = useApi();
  const toast = useToast();
  const { confirm, dialog } = useConfirm();
  const [vecinos, setVecinos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/vecinos')
      .then(setVecinos)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function eliminar(id) {
    if (!await confirm('Esta accion no se puede deshacer.', { title: 'Eliminar usuario', confirmLabel: 'Eliminar', destructive: true })) return;
    try {
      await api.del(`/vecinos/${id}`);
      setVecinos((prev) => prev.filter((v) => v.id !== id));
      toast.success('Usuario eliminado');
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function cambiarRol(id, rolActual) {
    const nuevoRol = rolActual === 'ADMIN' ? 'VECINO' : 'ADMIN';
    if (!await confirm(`El usuario pasara a ser ${nuevoRol}.`, { title: `Cambiar rol a ${nuevoRol}`, confirmLabel: 'Cambiar rol' })) return;
    try {
      const actualizado = await api.patch(`/vecinos/${id}`, { role: nuevoRol });
      setVecinos((prev) => prev.map((v) => v.id === id ? { ...v, role: actualizado.role } : v));
      toast.success(`Rol actualizado a ${nuevoRol}`);
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="page">
      <h1>Usuarios</h1>
      <p className="hint">Los vecinos se registran desde la pantalla de registro.</p>

      {loading ? (
        <p className="loading">Cargando...</p>
      ) : vecinos.length === 0 ? (
        <p className="empty">No hay usuarios registrados.</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr><th>Nombre</th><th>Email</th><th>Rol</th><th>Acciones</th></tr>
          </thead>
          <tbody>
            {vecinos.map((v) => (
              <tr key={v.id}>
                <td>{v.name}</td>
                <td>{v.email}</td>
                <td>
                  <span className={`badge badge-${v.role === 'ADMIN' ? 'admin' : 'vecino'}`}>
                    {v.role}
                  </span>
                </td>
                <td>
                  <button
                    className={v.role === 'ADMIN' ? 'btn-secondary' : ''}
                    onClick={() => cambiarRol(v.id, v.role)}
                  >
                    {v.role === 'ADMIN' ? 'Quitar admin' : 'Hacer admin'}
                  </button>
                  {' '}
                  <button className="btn-danger" onClick={() => eliminar(v.id)}>Eliminar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {dialog}
    </div>
  );
}
