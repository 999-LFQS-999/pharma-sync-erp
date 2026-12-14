import { useState } from 'react';
import WorkspaceShell from '../components/WorkspaceShell.jsx';
import { useErp } from '../context/ErpContext.jsx';
import { classifyExpiry } from '../core/fefo.js';
import { Pill, FlaskConical, ShieldAlert, CheckCircle2, Clock } from 'lucide-react';

export default function PharmacyWorkspace() {
  const { state, productSummaries, togglePrescriptionFlag, produceMagistralBatch } = useErp();
  const [feedback, setFeedback] = useState('');

  const handleToggleRx = async (prodId) => {
    setFeedback('');
    try {
      await togglePrescriptionFlag(prodId);
      setFeedback('Bandera clínica de receta médica actualizada.');
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const handleProduceMagistral = async (formulaId) => {
    setFeedback('');
    try {
      await produceMagistralBatch(formulaId);
      setFeedback('Nuevo lote magistral elaborado e incorporado a existencias FEFO.');
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const badgeForStatus = (status) => {
    if (status === 'expired' || status === 'critical') return { bg: 'rgba(255, 82, 82, 0.16)', color: 'var(--danger)' };
    if (status === 'warning') return { bg: 'rgba(245, 158, 11, 0.18)', color: '#D97706' };
    return { bg: 'rgba(0, 230, 118, 0.16)', color: 'var(--success)' };
  };

  return (
    <WorkspaceShell
      title="Regencia Farmacéutica & Laboratorio Magistral"
      subtitle="Control clínico de principios activos, semáforo de vencimientos FEFO (<30d / <90d) y producción magistral (sin costos financieros)."
      badgeText="Área Clínica"
    >
      {feedback && (
        <div className="ps-card" style={{ marginBottom: '16px', borderColor: 'var(--primary)', fontWeight: 600, fontSize: '13.5px' }}>
          {feedback}
        </div>
      )}

      <section className="ps-card" style={{ marginBottom: '22px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Pill size={18} /> Semáforo FEFO y Catálogo Clínico
        </h2>
        <div className="ps-table-wrap">
          <table className="ps-table">
            <thead>
              <tr>
                <th>Medicamento / SKU</th>
                <th>Principio Activo</th>
                <th>Stock Vigente</th>
                <th>Vencimiento Próximo</th>
                <th>Control Receta</th>
              </tr>
            </thead>
            <tbody>
              {productSummaries.map((p) => {
                const expInfo = p.nearestSellableExpiry ? classifyExpiry(p.nearestSellableExpiry) : { label: 'Sin lotes vigentes', status: 'expired' };
                const style = badgeForStatus(expInfo.status);
                return (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.name}</strong>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>{p.sku} · {p.presentation}</div>
                    </td>
                    <td>{p.activeIngredient}</td>
                    <td>
                      <strong>{p.validStock} u.</strong>
                      {p.expiredStock > 0 && (
                        <div style={{ fontSize: '11px', color: 'var(--danger)' }}>
                          +{p.expiredStock} vencidas bloqueadas
                        </div>
                      )}
                    </td>
                    <td>
                      <span className="ps-pill" style={{ background: style.bg, color: style.color, fontSize: '11.5px' }}>
                        <Clock size={12} /> {p.nearestSellableExpiry || 'N/A'} · {expInfo.label}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="ps-btn"
                        style={{ padding: '6px 10px', fontSize: '12px' }}
                        onClick={() => handleToggleRx(p.id)}
                      >
                        {p.requiresPrescription ? (
                          <span style={{ color: '#A855F7', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                            <ShieldAlert size={13} /> Receta Obligatoria
                          </span>
                        ) : (
                          <span style={{ color: 'var(--success)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                            <CheckCircle2 size={13} /> Venta Libre
                          </span>
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="ps-card">
        <h2 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <FlaskConical size={18} /> Laboratorio de Fórmulas Magistrales
        </h2>
        <div className="ps-grid-2">
          {(state.magistralFormulas || []).map((f) => (
            <div key={f.id} style={{ border: '1px solid var(--border)', borderRadius: '12px', padding: '16px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '6px' }}>{f.name}</h3>
              <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginBottom: '10px' }}>
                Tiempo de preparación: <strong>{f.prepMinutes} min</strong> · Rendimiento por lote: <strong>{f.yieldUnits} frascos</strong>
              </p>
              <ul style={{ paddingLeft: '18px', fontSize: '13px', marginBottom: '14px' }}>
                {f.ingredients.map((ing) => (
                  <li key={ing.name}>{ing.name} — {ing.qty}</li>
                ))}
              </ul>
              <button
                type="button"
                className="ps-btn ps-btn-primary"
                onClick={() => handleProduceMagistral(f.id)}
              >
                <FlaskConical size={15} /> Elaborar Lote (+{f.yieldUnits} u.)
              </button>
            </div>
          ))}
        </div>
      </section>
    </WorkspaceShell>
  );
}
