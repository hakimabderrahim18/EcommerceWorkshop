import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { api } from '../services/api.js';

const EMPTY_FORM = {
  name: '',
  description: '',
  price: '',
  category: '',
  stock: '10',
  active: true,
};

export default function AdminProductsTab() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadProducts() {
    setLoading(true);
    try {
      const data = await api.getAdminProducts();
      setProducts(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setImageFile(null);
    setImageUrlInput('');
    setShowForm(true);
    setError('');
  }

  function openEdit(p) {
    setEditingId(p._id);
    setForm({
      name: p.name,
      description: p.description,
      price: String(p.price),
      category: p.category,
      stock: String(p.stock),
      active: p.active,
    });
    setImageFile(null);
    setImageUrlInput(p.imageUrl?.startsWith('http') ? p.imageUrl : '');
    setShowForm(true);
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      const fd = new FormData();
      fd.append('name', form.name);
      fd.append('description', form.description);
      fd.append('price', form.price);
      fd.append('category', form.category);
      fd.append('stock', form.stock);
      fd.append('active', String(form.active));
      if (imageFile) {
        fd.append('image', imageFile);
      } else if (imageUrlInput.trim()) {
        fd.append('imageUrl', imageUrlInput.trim());
      }

      if (editingId) {
        await api.updateProduct(editingId, fd);
      } else {
        await api.createProduct(fd);
      }
      setShowForm(false);
      await loadProducts();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(p) {
    const fd = new FormData();
    fd.append('active', String(!p.active));
    try {
      const updated = await api.updateProduct(p._id, fd);
      setProducts((prev) => prev.map((item) => (item._id === p._id ? updated : item)));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Supprimer définitivement ce produit ?')) return;
    try {
      await api.deleteProduct(id);
      setProducts((prev) => prev.filter((p) => p._id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ fontSize: '1.4rem' }}>Catalogue Produits ({products.length})</h2>
        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} /> Ajouter un produit
        </button>
      </div>

      {error && <div className="alert-error" style={{ marginBottom: 14 }}>{error}</div>}

      {showForm && (
        <div className="panel" style={{ marginBottom: 20 }}>
          <h3 style={{ marginBottom: 12 }}>
            {editingId ? 'Modifier le produit' : 'Nouveau produit'}
          </h3>
          <form className="form-grid" onSubmit={handleSubmit}>
            <div className="form-row-2">
              <div className="field">
                <label>Nom du produit *</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label>Catégorie *</label>
                <input
                  placeholder="Ex. Luminaire, Maroquinerie..."
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="field">
                <label>Prix (DA) *</label>
                <input
                  type="number"
                  min={1}
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label>Stock initial *</label>
                <input
                  type="number"
                  min={0}
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label>Description *</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                required
              />
            </div>

            <div className="form-row-2">
              <div className="field">
                <label>Image depuis votre appareil {editingId ? '(facultatif)' : ''}</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                />
              </div>
              <div className="field">
                <label>Ou lien image direct (URL)</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                />
              </div>
            </div>

            <div className="field" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                id="activeCheck"
                type="checkbox"
                style={{ width: 'auto' }}
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
              />
              <label htmlFor="activeCheck" style={{ margin: 0 }}>Visible sur la boutique</label>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-primary" type="submit" disabled={saving}>
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </button>
              <button className="btn btn-secondary" type="button" onClick={() => setShowForm(false)}>
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="panel">
        {loading ? (
          <p>Chargement...</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Image</th>
                  <th>Produit</th>
                  <th>Catégorie</th>
                  <th>Prix</th>
                  <th>Stock</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        style={{ width: 52, height: 42, objectFit: 'cover', borderRadius: 8 }}
                      />
                    </td>
                    <td><strong>{p.name}</strong></td>
                    <td>{p.category}</td>
                    <td>{p.price.toLocaleString('fr-FR')} DA</td>
                    <td>{p.stock}</td>
                    <td>
                      <button
                        className={`btn btn-sm ${p.active ? 'btn-secondary' : 'btn-danger'}`}
                        onClick={() => handleToggleActive(p)}
                      >
                        {p.active ? 'Actif' : 'Désactivé'}
                      </button>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="icon-btn" onClick={() => openEdit(p)} title="Modifier">
                          <Pencil size={15} />
                        </button>
                        <button className="icon-btn" onClick={() => handleDelete(p._id)} title="Supprimer">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
