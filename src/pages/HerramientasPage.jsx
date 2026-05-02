import { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import '../styles/herramientas.css';

const ESTADOS = ['DISPONIBLE', 'EN_PRESTAMO', 'EN_MANTENIMIENTO', 'DANIADA'];
const EMPTY = { nombre: '', tipo: '', estado: 'DISPONIBLE', descripcion: '' };

export default function HerramientasPage() {
  const api = useApi();
  const [herramientas, setHerramientas] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, []);

  async function load() {
    try {
      const data = await api.get('/herramientas');
      setHerramientas(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      if (editId) {
        await api.patch(`/herramientas/${editId}`, form);
        setEditId(null);
      } else {
        await api.post('/herramientas', form);
      }
      setForm(EMPTY);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Eliminar esta herramienta?')) return;
    try {
      await api.del(`/herramientas/${id}`);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  function startEdit(h) {
    setEditId(h.id);
    setForm({ nombre: h.nombre, tipo: h.tipo, estado: h.estado, descripcion: h.descripcion ?? '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelEdit() {
    setEditId(null);
    setForm(EMPTY);
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <div className="page">
      <h1>Herramientas</h1>

      <form className="card-form" onSubmit={handleSubmit}>
        <h3>{editId ? 'Editar herramienta' : 'Nueva herramienta'}</h3>
        {error && <p className="error form-error">{error}</p>}
        <input placeholder="Nombre" value={form.nombre} onChange={set('nombre')} required />
        <input placeholder="Tipo (ej: Carpinteria)" value={form.tipo} onChange={set('tipo')} required />
        <select value={form.estado} onChange={set('estado')}>
          {ESTADOS.map((e) => <option key={e} value={e}>{e.replace('_', ' ')}</option>)}
        </select>
        <input placeholder="Descripcion (opcional)" value={form.descripcion} onChange={set('descripcion')} />
        <div className="form-actions">
          <button type="submit">{editId ? 'Guardar cambios' : 'Agregar'}</button>
          {editId && <button type="button" className="btn-secondary" onClick={cancelEdit}>Cancelar</button>}
        </div>
      </form>

      {loading ? (
        <p className="loading">Cargando...</p>
      ) : herramientas.length === 0 ? (
        <p className="empty">No hay herramientas registradas.</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Tipo</th>
              <th>Estado</th>
              <th>Descripcion</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {herramientas.map((h) => (
              <tr key={h.id} className={editId === h.id ? 'row-editing' : ''}>
                <td>{h.nombre}</td>
                <td>{h.tipo}</td>
                <td>
                  <span className={`badge badge-${h.estado.toLowerCase()}`}>
                    {h.estado.replace(/_/g, ' ')}
                  </span>
                </td>
                <td>{h.descripcion ?? '-'}</td>
                <td>
                  <button onClick={() => startEdit(h)}>Editar</button>
                  <button className="btn-danger" onClick={() => handleDelete(h.id)}>Eliminar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
