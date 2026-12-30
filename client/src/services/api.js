const rawApiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');
const API_URL = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`;

function getToken() {
  return localStorage.getItem('atelier_admin_token');
}

export function setToken(token) {
  localStorage.setItem('atelier_admin_token', token);
}

export function clearToken() {
  localStorage.removeItem('atelier_admin_token');
}

export function hasToken() {
  return Boolean(getToken());
}

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    if (res.status === 401 && path !== '/auth/login') {
      clearToken();
    }
    const msg = data.error ? `${data.message} (${data.error})` : (data.message || 'Une erreur est survenue.');
    throw new Error(msg);
  }
  return data;
}

export const api = {
  // Public
  getProducts: (search = '', category = '') => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category && category !== 'Toutes') params.set('category', category);
    const qs = params.toString();
    return request(`/products${qs ? `?${qs}` : ''}`);
  },
  createOrder: (payload) =>
    request('/orders', { method: 'POST', body: JSON.stringify(payload) }),

  // Auth
  login: (password) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ password }) }),
  verifyAuth: () => request('/auth/verify'),

  // Admin Produits
  getAdminProducts: () => request('/products/admin'),
  createProduct: (formData) =>
    request('/products', { method: 'POST', body: formData }),
  updateProduct: (id, formData) =>
    request(`/products/${id}`, { method: 'PUT', body: formData }),
  deleteProduct: (id) =>
    request(`/products/${id}`, { method: 'DELETE' }),

  // Admin Commandes
  getOrders: (status = '', search = '') => {
    const params = new URLSearchParams();
    if (status && status !== 'toutes') params.set('status', status);
    if (search) params.set('search', search);
    const qs = params.toString();
    return request(`/orders${qs ? `?${qs}` : ''}`);
  },
  updateOrderStatus: (id, status) =>
    request(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  // Admin KPI
  getKpi: (days = 7) => request(`/kpi?days=${days}`),
};
