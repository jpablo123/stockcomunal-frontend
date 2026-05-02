import { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import '../styles/table.css';

export default function VecinosPage() {
  const api = useApi();
  const [vecinos, setVecinos] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/vecinos')
      .then(setVecinos)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function eliminar(id) {
    if (!confirm('Eliminar este vecino?')) return;
    try {
      await api.del(`/vecinos/${id}`);
      setVecinos((prev) => prev.filter((v) => v.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="page">
      <h1>Vecinos</h1>
      <p className="hint">Los vecinos se registran desde la pantalla de registro.</p>
      {error && <p className="error">{error}</p>}
      {loading ? (
        <p className="loading">Cargando...</p>
      ) : vecinos.length === 0 ? (
        <p className="empty">No hay vecinos registrados.</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr><th>Nombre</th><th>Email</th><th>Accion</th></tr>
          </thead>
          <tbody>
            {vecinos.map((v) => (
              <tr key={v.id}>
                <td>{v.name}</td>
                <td>{v.email}</td>
                <td>
                  <button className="btn-danger" onClick={() => eliminar(v.id)}>Eliminar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
