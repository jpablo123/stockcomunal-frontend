import { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import '../styles/herramientas.css';
import '../styles/prestamos.css';

const ESTADO_LABEL = {
  PENDIENTE:            'Pendiente de aprobacion',
  APROBADO:             'Aprobado',
  RECHAZADO:            'Rechazado',
  PENDIENTE_DEVOLUCION: 'Devolucion en verificacion',
  DEVUELTO:             'Devuelto',
};

export default function MisPrestamosPage() {
  const api = useApi();
  const toast = useToast();
  const [prestamos, setPrestamos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [notas, setNotas] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => { cargar(); }, []);

  async function cargar() {
    try {
      setPrestamos(await api.get('/prestamos/mios'));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  function abrirModal(prestamo) { setModal(prestamo); setNotas(''); }
  function cerrarModal()        { setModal(null);     setNotas(''); }

  async function confirmarDevolucion() {
    setEnviando(true);
    try {
      await api.patch(`/prestamos/${modal.id}/devolver`, { notasDevolucion: notas || undefined });
      toast.success('Devolucion confirmada. El admin la verificara pronto.');
      cerrarModal();
      cargar();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="page">
      <h1>Mis prestamos</h1>

      {loading ? (
        <p className="loading">Cargando...</p>
      ) : prestamos.length === 0 ? (
        <p className="empty">No tienes prestamos todavia. Solicita una herramienta desde la lista.</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Herramienta</th><th>Solicitado</th><th>Estado</th><th>Notas admin</th><th>Accion</th>
            </tr>
          </thead>
          <tbody>
            {prestamos.map((p) => (
              <tr key={p.id}>
                <td>{p.herramienta?.nombre ?? '-'}</td>
                <td>{new Date(p.createdAt).toLocaleDateString('es-CO')}</td>
                <td>
                  <span className={`badge badge-${p.estado.toLowerCase()}`}>
                    {ESTADO_LABEL[p.estado] ?? p.estado}
                  </span>
                </td>
                <td>{p.notas ?? '-'}</td>
                <td>
                  {p.estado === 'APROBADO' && (
                    <button className="btn-devolver" onClick={() => abrirModal(p)}>
                      Ya lo devolvi
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {modal && (
        <div className="modal-overlay" onClick={cerrarModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Confirmar devolucion</h3>
            <p>
              Estas devolviendo <strong>{modal.herramienta?.nombre}</strong>.
              El admin verificara la devolucion antes de cerrar el prestamo.
            </p>
            <textarea
              placeholder="Notas de devolucion (opcional)"
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
            />
            <div className="modal-actions">
              <button className="btn-cancel-modal" onClick={cerrarModal}>Cancelar</button>
              <button className="btn-confirm" disabled={enviando} onClick={confirmarDevolucion}>
                {enviando ? 'Enviando...' : 'Confirmar devolucion'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
