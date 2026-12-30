import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, Lock } from 'lucide-react';
import { api, clearToken, hasToken, setToken } from '../services/api.js';
import AdminKpiTab from '../components/AdminKpiTab.jsx';
import AdminOrdersTab from '../components/AdminOrdersTab.jsx';
import AdminProductsTab from '../components/AdminProductsTab.jsx';

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [tab, setTab] = useState('kpi');

  useEffect(() => {
    if (!hasToken()) {
      setChecking(false);
      return;
    }
    api
      .verifyAuth()
      .then(() => setAuthenticated(true))
      .catch(() => clearToken())
      .finally(() => setChecking(false));
  }, []);

  async function handleLogin(e) {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const { token } = await api.login(password);
      setToken(token);
      setAuthenticated(true);
      setPassword('');
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoggingIn(false);
    }
  }

  function handleLogout() {
    clearToken();
    setAuthenticated(false);
  }

  if (checking) {
    return <div className="container" style={{ padding: 48 }}>Vérification de session...</div>;
  }

  if (!authenticated) {
    return (
      <div className="modal-backdrop" style={{ background: 'var(--bg)' }}>
        <div className="modal-card" style={{ maxWidth: 400, border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <Lock size={22} color="var(--accent)" />
            <h1 style={{ fontSize: '1.5rem' }}>Administration Atelier</h1>
          </div>
          <p style={{ color: 'var(--ink-muted)', marginTop: 0, fontSize: '0.92rem' }}>
            Entrez le mot de passe administrateur pour gérer les commandes, produits et KPI.
          </p>
          <form className="form-grid" onSubmit={handleLogin}>
            {loginError && <div className="alert-error">{loginError}</div>}
            <div className="field">
              <label htmlFor="adminPass">Mot de passe</label>
              <input
                id="adminPass"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button className="btn btn-primary" type="submit" disabled={loggingIn}>
              {loggingIn ? 'Connexion...' : 'Se connecter'}
            </button>
            <Link to="/" style={{ textAlign: 'center', fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
              ← Retour à la boutique
            </Link>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="container admin-nav">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <strong className="font-serif" style={{ fontSize: '1.2rem' }}>L'Atelier Admin</strong>
            <Link to="/" style={{ fontSize: '0.82rem', color: '#fbbf24' }}>
              Voir la boutique →
            </Link>
          </div>

          <div className="admin-tabs">
            <button className={`tab-btn ${tab === 'kpi' ? 'active' : ''}`} onClick={() => setTab('kpi')}>
              KPI & Graphiques
            </button>
            <button className={`tab-btn ${tab === 'orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>
              Commandes
            </button>
            <button className={`tab-btn ${tab === 'products' ? 'active' : ''}`} onClick={() => setTab('products')}>
              Produits
            </button>
            <button className="tab-btn" onClick={handleLogout} title="Déconnexion">
              <LogOut size={15} style={{ verticalAlign: 'middle' }} />
            </button>
          </div>
        </div>
      </header>

      <main className="container" style={{ paddingTop: 24, paddingBottom: 48 }}>
        {tab === 'kpi' && <AdminKpiTab />}
        {tab === 'orders' && <AdminOrdersTab />}
        {tab === 'products' && <AdminProductsTab />}
      </main>
    </div>
  );
}
