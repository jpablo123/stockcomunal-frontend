import { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import '../styles/table.css';

const EMPTY = { herramientaId: '', vecinoId: '', notas: '' };

export default function PrestamoPage() {
  const api = useApi();
  const [prestamos, setPrestamos] = useState([]);
  const [herramientas, setHerramientas] = useState([]);
  const [vecinos, setVecinos] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/prestamos'), api.get('/herramientas'), api.get('/vecinos')])
      .then(([p, h, v]) => {
        setPrestamos(p);
        setHerramientas(h.filter((x) => x.estado === 'DISPONIBLE'));
        setVecinos(v);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function reload() {
    const [p, h] = await Promise.all([api.get('/prestamos'), api.get('/herramientas')]);
    setPrestamos(p);
    setHerramientas(h.filter((x) => x.estado === 'DISPONIBLE'));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/prestamos', form);
      setForm(EMPTY);
      reload();
    } catch (err) {
      setError(err.message);
    }
  }

  async function devolver(id) {
    try {
      await api.patch(`/prestamos/${id}/devolver`);
      reload();
    } catch (err) {
      setError(err.message);
    }
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const activos = prestamos.filter((p) => !p.devuelto);
  const devueltos = prestamos.filter((p) => p.devuelto);

  return (
    <div className="page">
      <h1>Prestamos</h1>

      <form className="card-form" onSubmit={handleSubmit}>
        <h3>Nuevo prestamo</h3>
        {error && <p className="error form-error">{error}</p>}
        <select value={form.herramientaId} onChange={set('herramientaId')} required>
          <option value="">Seleccionar herramienta disponible</option>
          {herramientas.map((h) => (
            <option key={h.id} value={h.id}>{h.nombre} -- {h.tipo}</option>
          ))}
        </select>
        <select value={form.vecinoId} onChange={set('vecinoId')} required>
          <option value="">Seleccionar vecino</option>
          {vecinos.map((v) => (
            <option key={v.id} value={v.id}>{v.name} -- {v.email}</option>
          ))}
        </select>
        <input placeholder="Notas (opcional)" value={form.notas} onChange={set('notas')} />
        <div className="form-actions">
          <button type="submit">Registrar prestamo</button>
        </div>
      </form>

      {loading ? (
        <p className="loading">Cargando...</p>
      ) : (
        <>
          <h2 className="section-title">Activos ({activos.length})</h2>
          {activos.length === 0 ? (
            <p className="empty">No hay prestamos activos.</p>
          ) : (
            <table className="data-table">
              <thead>
                <tr><th>Herramienta</th><th>Vecino</th><th>Notas</th><th>Accion</th></tr>
              </thead>
              <tbody>
                {activos.map((p) => (
                  <tr key={p.id}>
                    <td>{p.herramienta?.nombre ?? '-'}</td>
                    <td>{p.vecino?.name ?? '-'}</td>
                    <td>{p.notas ?? '-'}</td>
                    <td>
                      <button onClick={() => devolver(p.id)}>Marcar devuelto</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h2 className="section-title">Historial devueltos ({devueltos.length})</h2>
          {devueltos.length === 0 ? (
            <p className="empty">Ningun prestamo devuelto aun.</p>
          ) : (
            <table className="data-table">
              <thead>
                <tr><th>Herramienta</th><th>Vecino</th><th>Notas</th></tr>
              </thead>
              <tbody>
                {devueltos.map((p) => (
                  <tr key={p.id} className="row-devuelto">
                    <td>{p.herramienta?.nombre ?? '-'}</td>
                    <td>{p.vecino?.name ?? '-'}</td>
                    <td>{p.notas ?? '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
  );
}
