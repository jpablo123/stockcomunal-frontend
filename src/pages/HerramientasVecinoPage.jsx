import { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import '../styles/herramientas.css';
import '../styles/prestamos.css';

export default function HerramientasVecinoPage() {
  const api = useApi();
  const toast = useToast();
  const [herramientas, setHerramientas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [solicitando, setSolicitando] = useState(null);

  useEffect(() => {
    api.get('/herramientas')
      .then(setHerramientas)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function solicitar(herramienta) {
    setSolicitando(herramienta.id);
    try {
      await api.post('/prestamos', { herramientaId: herramienta.id });
      toast.success(`Solicitud enviada para "${herramienta.nombre}". El admin la revisara pronto.`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSolicitando(null);
    }
  }

  return (
    <div className="page">
      <h1>Herramientas disponibles</h1>
      <p className="hint">Haz clic en "Solicitar" para pedir prestada una herramienta disponible.</p>

      {loading ? (
        <p className="loading">Cargando...</p>
      ) : herramientas.length === 0 ? (
        <p className="empty">No hay herramientas registradas.</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Nombre</th><th>Tipo</th><th>Estado</th><th>Descripcion</th><th>Accion</th>
            </tr>
          </thead>
          <tbody>
            {herramientas.map((h) => (
              <tr key={h.id}>
                <td>{h.nombre}</td>
                <td>{h.tipo}</td>
                <td>
                  <span className={`badge badge-${h.estado.toLowerCase()}`}>
                    {h.estado.replace(/_/g, ' ')}
                  </span>
                </td>
                <td>{h.descripcion ?? '-'}</td>
                <td>
                  {h.estado === 'DISPONIBLE' ? (
                    <button
                      className="btn-solicitar"
                      disabled={solicitando === h.id}
                      onClick={() => solicitar(h)}
                    >
                      {solicitando === h.id ? 'Enviando...' : 'Solicitar'}
                    </button>
                  ) : (
                    <span style={{ color: '#aaa', fontSize: '0.8rem' }}>No disponible</span>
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
