import { useEffect, useState } from 'react';
import { api } from '../services/api.js';

const STATUS_OPTIONS = ['nouvelle', 'confirmée', 'expédiée', 'livrée', 'annulée'];

export default function AdminOrdersTab() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('toutes');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function fetchOrders() {
    setLoading(true);
    setError('');
    try {
      const data = await api.getOrders(statusFilter, search);
      setOrders(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchOrders();
  }, [statusFilter]);

  async function handleStatusChange(orderId, newStatus) {
    setError('');
    try {
      const updated = await api.updateOrderStatus(orderId, newStatus);
      setOrders((prev) => prev.map((o) => (o._id === orderId ? updated : o)));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="panel">
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between', marginBottom: 16 }}>
        <form
          style={{ display: 'flex', gap: 8, flex: 1, maxWidth: 420 }}
          onSubmit={(e) => {
            e.preventDefault();
            fetchOrders();
          }}
        >
          <input
            className="search-input"
            style={{ paddingLeft: 14 }}
            type="search"
            placeholder="Client, téléphone, wilaya..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button className="btn btn-secondary" type="submit">Chercher</button>
        </form>

        <div className="cat-pills">
          {['toutes', ...STATUS_OPTIONS].map((st) => (
            <button
              key={st}
              className={`cat-btn ${statusFilter === st ? 'active' : ''}`}
              onClick={() => setStatusFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="alert-error" style={{ marginBottom: 14 }}>{error}</div>}

      {loading ? (
        <p>Chargement des commandes...</p>
      ) : orders.length === 0 ? (
        <p style={{ color: 'var(--ink-muted)' }}>Aucune commande trouvée.</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Client & Tél</th>
                <th>Wilaya / Adresse</th>
                <th>Produit</th>
                <th>Total</th>
                <th>Telegram</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o._id}>
                  <td>
                    {new Intl.DateTimeFormat('fr-DZ', {
                      timeZone: 'Africa/Algiers',
                      dateStyle: 'short',
                      timeStyle: 'short',
                    }).format(new Date(o.createdAt))}
                  </td>
                  <td>
                    <strong>{o.customerName}</strong>
                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{o.phone}</div>
                  </td>
                  <td>
                    <strong>{o.wilaya}</strong>
                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{o.address}</div>
                    {o.note && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--accent-dark)' }}>
                        Note : {o.note}
                      </div>
                    )}
                  </td>
                  <td>
                    {o.productName} <strong>× {o.quantity}</strong>
                  </td>
                  <td>
                    <strong>{o.totalAmount.toLocaleString('fr-FR')} DA</strong>
                    {typeof o.deliveryFee === 'number' && (
                      <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                        dont {o.deliveryFee.toLocaleString('fr-FR')} DA livr.
                      </div>
                    )}
                  </td>
                  <td>
                    <span
                      style={{
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        color: o.telegramStatus === 'notifiée' ? 'var(--olive)' : 'var(--danger)',
                      }}
                    >
                      {o.telegramStatus}
                    </span>
                  </td>
                  <td>
                    <select
                      className={`status-badge status-${o.status}`}
                      style={{ border: '1px solid var(--border)', cursor: 'pointer' }}
                      value={o.status}
                      onChange={(e) => handleStatusChange(o._id, e.target.value)}
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
