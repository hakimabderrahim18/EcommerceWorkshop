import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api } from '../services/api.js';

export default function AdminKpiTab() {
  const [days, setDays] = useState(7);
  const [kpi, setKpi] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .getKpi(days)
      .then((data) => {
        if (active) setKpi(data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [days]);

  if (loading) return <p>Chargement des indicateurs...</p>;
  if (error) return <div className="alert-error">{error}</div>;
  if (!kpi) return null;

  const { summary, salesByDay, topProducts, topWilayas, lowStockProducts } = kpi;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 10 }}>
        <h2 style={{ fontSize: '1.4rem' }}>Tableau de bord KPI (Africa/Algiers)</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className={`cat-btn ${days === 7 ? 'active' : ''}`}
            onClick={() => setDays(7)}
          >
            7 derniers jours
          </button>
          <button
            className={`cat-btn ${days === 30 ? 'active' : ''}`}
            onClick={() => setDays(30)}
          >
            30 derniers jours
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Chiffre d'affaires (Livrées)</div>
          <div className="kpi-value">{summary.revenue.toLocaleString('fr-FR')} DA</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Nombre de commandes</div>
          <div className="kpi-value">{summary.totalOrders}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Panier moyen</div>
          <div className="kpi-value">{summary.averageBasket.toLocaleString('fr-FR')} DA</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Taux de confirmation</div>
          <div className="kpi-value">{summary.confirmationRate} %</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Taux de livraison</div>
          <div className="kpi-value" style={{ color: 'var(--olive)' }}>{summary.deliveryRate} %</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Taux d'annulation</div>
          <div className="kpi-value" style={{ color: 'var(--danger)' }}>{summary.cancellationRate} %</div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="panel">
          <h3 style={{ marginBottom: 14, fontSize: '1.1rem' }}>
            Ventes & Commandes par jour ({days} j)
          </h3>
          <div style={{ width: '100%', height: 270 }}>
            <ResponsiveContainer>
              <AreaChart data={salesByDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5ddd0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="chiffreAffaires"
                  name="CA Livré (DA)"
                  stroke="#b45309"
                  fill="#fde68a"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <h3 style={{ marginBottom: 14, fontSize: '1.1rem' }}>Top Wilayas</h3>
          {topWilayas.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)' }}>Aucune donnée sur cette période.</p>
          ) : (
            <div style={{ width: '100%', height: 270 }}>
              <ResponsiveContainer>
                <BarChart data={topWilayas} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5ddd0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis dataKey="wilaya" type="category" width={110} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="commandes" name="Commandes" fill="#1f1d1a" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="charts-grid">
        <div className="panel">
          <h3 style={{ marginBottom: 12, fontSize: '1.1rem' }}>Top Produits</h3>
          {topProducts.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)' }}>Aucune vente sur cette période.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Produit</th>
                    <th>Qté</th>
                    <th>CA Livré</th>
                  </tr>
                </thead>
                <tbody>
                  {topProducts.map((p) => (
                    <tr key={p.name}>
                      <td><strong>{p.name}</strong></td>
                      <td>{p.quantite}</td>
                      <td>{p.ca.toLocaleString('fr-FR')} DA</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="panel">
          <h3 style={{ marginBottom: 12, fontSize: '1.1rem' }}>Alertes Stock Faible (≤ 5)</h3>
          {lowStockProducts.length === 0 ? (
            <p style={{ color: 'var(--olive)' }}>Tous les stocks sont suffisants.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Produit</th>
                    <th>Stock restant</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStockProducts.map((p) => (
                    <tr key={p._id}>
                      <td>{p.name}</td>
                      <td>
                        <strong style={{ color: p.stock === 0 ? 'var(--danger)' : 'var(--accent)' }}>
                          {p.stock}
                        </strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
