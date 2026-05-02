import { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import '../styles/herramientas.css';
import '../styles/prestamos.css';

const TABS = [
  { label: 'Todos',         value: '' },
  { label: 'Pendientes',    value: 'PENDIENTE' },
  { label: 'Aprobados',     value: 'APROBADO' },
  { label: 'Por verificar', value: 'PENDIENTE_DEVOLUCION' },
  { label: 'Devueltos',     value: 'DEVUELTO' },
  { label: 'Rechazados',    value: 'RECHAZADO' },
];

const ESTADO_LABEL = {
  PENDIENTE:            'Pendiente',
  APROBADO:             'Aprobado',
  RECHAZADO:            'Rechazado',
  PENDIENTE_DEVOLUCION: 'Por verificar',
  DEVUELTO:             'Devuelto',
};

const ACCION_MSG = {
  aprobar:   'Prestamo aprobado',
  rechazar:  'Prestamo rechazado',
  verificar: 'Devolucion verificada',
};

export default function AdminPrestamosPage() {
  const api = useApi();
  const toast = useToast();
  const [prestamos, setPrestamos] = useState([]);
  const [tab, setTab] = useState('');
  const [loading, setLoading] = useState(true);
  const [accionando, setAccionando] = useState(null);

  useEffect(() => { cargar(); }, [tab]);

  async function cargar() {
    setLoading(true);
    try {
      const path = tab ? `/prestamos?estado=${tab}` : '/prestamos';
      setPrestamos(await api.get(path));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function accion(id, endpoint) {
    setAccionando(id);
    try {
      await api.patch(`/prestamos/${id}/${endpoint}`);
      toast.success(ACCION_MSG[endpoint] ?? 'Accion realizada');
      cargar();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAccionando(null);
    }
  }

  return (
    <div className="page">
      <h1>Gestion de prestamos</h1>

      <div className="tabs">
        {TABS.map((t) => (
          <button
            key={t.value}
            className={`tab-btn${tab === t.value ? ' active' : ''}`}
            onClick={() => setTab(t.value)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="loading">Cargando...</p>
      ) : prestamos.length === 0 ? (
        <p className="empty">No hay prestamos en esta categoria.</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Vecino</th><th>Herramienta</th><th>Solicitado</th>
              <th>Estado</th><th>Notas</th><th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {prestamos.map((p) => (
              <tr key={p.id}>
                <td>{p.vecino?.name ?? '-'}</td>
                <td>{p.herramienta?.nombre ?? '-'}</td>
                <td>{new Date(p.createdAt).toLocaleDateString('es-CO')}</td>
                <td>
                  <span className={`badge badge-${p.estado.toLowerCase()}`}>
                    {ESTADO_LABEL[p.estado] ?? p.estado}
                  </span>
                </td>
                <td style={{ fontSize: '0.8rem', color: '#555' }}>
                  {p.notas && <div>{p.notas}</div>}
                  {p.notasDevolucion && <div style={{ color: '#7a3e00' }}>Dev: {p.notasDevolucion}</div>}
                </td>
                <td>
                  {p.estado === 'PENDIENTE' && (
                    <>
                      <button
                        disabled={accionando === p.id}
                        onClick={() => accion(p.id, 'aprobar')}
                        style={{ padding: '0.3rem 0.75rem', border: 'none', borderRadius: '4px', cursor: 'pointer', background: '#1a7a3c', color: 'white', fontSize: '0.8rem', marginRight: '0.3rem' }}
                      >
                        Aprobar
                      </button>
                      <button
                        className="btn-danger"
                        disabled={accionando === p.id}
                        onClick={() => accion(p.id, 'rechazar')}
                      >
                        Rechazar
                      </button>
                    </>
                  )}
                  {p.estado === 'PENDIENTE_DEVOLUCION' && (
                    <button
                      disabled={accionando === p.id}
                      onClick={() => accion(p.id, 'verificar')}
                      style={{ padding: '0.3rem 0.75rem', border: 'none', borderRadius: '4px', cursor: 'pointer', background: '#d07000', color: 'white', fontSize: '0.8rem' }}
                    >
                      {accionando === p.id ? 'Procesando...' : 'Verificar devolucion'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
