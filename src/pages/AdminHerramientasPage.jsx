import { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../hooks/useConfirm';
import '../styles/herramientas.css';

const ESTADOS = ['DISPONIBLE', 'EN_PRESTAMO', 'EN_MANTENIMIENTO', 'DANIADA'];
const EMPTY = { nombre: '', tipo: '', estado: 'DISPONIBLE', descripcion: '' };

export default function AdminHerramientasPage() {
  const api = useApi();
  const toast = useToast();
  const { confirm, dialog } = useConfirm();
  const [herramientas, setHerramientas] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { cargar(); }, []);

  async function cargar() {
    try {
      setHerramientas(await api.get('/herramientas'));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (editId) {
        await api.patch(`/herramientas/${editId}`, form);
        toast.success('Cambios guardados');
        setEditId(null);
      } else {
        await api.post('/herramientas', form);
        toast.success('Herramienta agregada');
      }
      setForm(EMPTY);
      cargar();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleDelete(id) {
    if (!await confirm('Esta accion no se puede deshacer.', { title: 'Eliminar herramienta', confirmLabel: 'Eliminar', destructive: true })) return;
    try {
      await api.del(`/herramientas/${id}`);
      toast.success('Herramienta eliminada');
      cargar();
    } catch (err) {
      toast.error(err.message);
    }
  }

  function startEdit(h) {
    setEditId(h.id);
    setForm({ nombre: h.nombre, tipo: h.tipo, estado: h.estado, descripcion: h.descripcion ?? '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelEdit() { setEditId(null); setForm(EMPTY); }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <div className="page">
      <h1>Herramientas</h1>

      <form className="card-form" onSubmit={handleSubmit}>
        <h3>{editId ? 'Editar herramienta' : 'Nueva herramienta'}</h3>
        <input placeholder="Nombre" value={form.nombre} onChange={set('nombre')} required />
        <input placeholder="Tipo (ej: Carpinteria)" value={form.tipo} onChange={set('tipo')} required />
        <select value={form.estado} onChange={set('estado')}>
          {ESTADOS.map((e) => <option key={e} value={e}>{e.replace(/_/g, ' ')}</option>)}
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
              <th>Nombre</th><th>Tipo</th><th>Estado</th><th>Descripcion</th><th>Acciones</th>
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

      {dialog}
    </div>
  );
}
