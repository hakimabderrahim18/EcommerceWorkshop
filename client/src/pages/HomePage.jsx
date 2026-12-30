import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShoppingBag, ShieldCheck, Truck, Hammer, Lock } from 'lucide-react';
import { api } from '../services/api.js';
import OrderModal from '../components/OrderModal.jsx';

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Toutes');
  const [selectedProduct, setSelectedProduct] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getProducts()
      .then((data) => {
        if (active) setProducts(data);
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
  }, []);

  const categories = useMemo(() => {
    const unique = [...new Set(products.map((p) => p.category))];
    return ['Toutes', ...unique];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = category === 'Toutes' || p.category === category;
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [products, search, category]);

  return (
    <div>
      <header className="site-header">
        <div className="container header-inner">
          <div className="brand">
            <span className="brand-mark">A</span>
            <span>L'Atelier</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="trust-pill">Paiement à la livraison • 58 Wilayas</span>
            <Link to="/admin" className="btn btn-secondary btn-sm">
              <Lock size={14} />
              Administration
            </Link>
          </div>
        </div>
      </header>

      <main className="container">
        <section className="hero">
          <div className="hero-card">
            <div>
              <span className="hero-tag">Savoir-faire & Pièces Uniques</span>
              <h1>Créations artisanales façonnées avec passion</h1>
              <p>
                Découvrez les pièces fabriquées à la main dans notre atelier. Commandez
                directement en 30 secondes sans carte bancaire et payez uniquement à la réception.
              </p>
              <div className="hero-badges">
                <span className="hero-badge"><Hammer size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />Fait main en Algérie</span>
                <span className="hero-badge"><Truck size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />Livraison 58 Wilayas</span>
                <span className="hero-badge"><ShieldCheck size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />Confirmation téléphonique rapide</span>
              </div>
            </div>
          </div>
        </section>

        <section className="controls">
          <div className="search-box">
            <Search size={18} />
            <input
              className="search-input"
              type="search"
              placeholder="Rechercher un produit..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="cat-pills">
            {categories.map((cat) => (
              <button
                key={cat}
                className={`cat-btn ${category === cat ? 'active' : ''}`}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        {error && <div className="alert-error" style={{ marginBottom: 20 }}>{error}</div>}

        {loading ? (
          <p style={{ color: 'var(--ink-muted)', padding: '32px 0' }}>
            Chargement des créations de l'atelier...
          </p>
        ) : filteredProducts.length === 0 ? (
          <p style={{ color: 'var(--ink-muted)', padding: '32px 0' }}>
            Aucun produit ne correspond à votre recherche.
          </p>
        ) : (
          <section className="product-grid">
            {filteredProducts.map((product) => {
              const outOfStock = product.stock <= 0;
              return (
                <article className="product-card" key={product._id}>
                  <div className="product-img-wrap">
                    <img src={product.imageUrl} alt={product.name} loading="lazy" />
                    <span className="cat-tag">{product.category}</span>
                  </div>
                  <div className="product-body">
                    <h2 className="product-title">{product.name}</h2>
                    <p className="product-desc">{product.description}</p>
                    <div className="product-footer">
                      <div>
                        <span className="price-tag">
                          {product.price.toLocaleString('fr-FR')} DA
                        </span>
                        <span className="stock-note">
                          {outOfStock
                            ? 'Rupture de stock'
                            : product.stock <= 5
                            ? `Plus que ${product.stock} en stock`
                            : 'Disponible'}
                        </span>
                      </div>
                      <button
                        className="btn btn-primary"
                        disabled={outOfStock}
                        onClick={() => setSelectedProduct(product)}
                      >
                        <ShoppingBag size={16} />
                        {outOfStock ? 'Épuisé' : 'Commander'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>

      <footer className="site-footer">
        <div className="container">
          © {new Date().getFullYear()} L'Atelier — Artisanat & Boutique en ligne (Algérie)
        </div>
      </footer>

      {selectedProduct && (
        <OrderModal product={selectedProduct} onClose={() => setSelectedProduct(null)} />
      )}
    </div>
  );
}
