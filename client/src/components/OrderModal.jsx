import { useState } from 'react';
import { X, CheckCircle2, ShoppingBag } from 'lucide-react';
import { WILAYAS, getDeliveryFee } from '../data/wilayas.js';
import { api } from '../services/api.js';

const PHONE_REGEX = /^(05|06|07)\d{8}$/;

export default function OrderModal({ product, onClose }) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [wilaya, setWilaya] = useState('16 - Alger');
  const [address, setAddress] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  const subtotal = product.price * quantity;
  const deliveryFee = getDeliveryFee(wilaya);
  const total = subtotal + deliveryFee;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const cleanPhone = phone.replace(/[\s.-]/g, '');
    if (!customerName.trim()) {
      setError('Veuillez entrer votre nom complet.');
      return;
    }
    if (!PHONE_REGEX.test(cleanPhone)) {
      setError('Numéro invalide. Utilisez un numéro algérien à 10 chiffres (05, 06 ou 07).');
      return;
    }
    if (!address.trim()) {
      setError('Veuillez indiquer votre adresse ou commune.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.createOrder({
        productId: product._id,
        quantity,
        customerName: customerName.trim(),
        phone: cleanPhone,
        wilaya,
        address: address.trim(),
        note: note.trim(),
      });
      setConfirmation(res);
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: 'purchase',
        ecommerce: {
          transaction_id: res.orderId,
          value: res.totalAmount,
          currency: 'DZD',
          items: [
            {
              item_id: product._id,
              item_name: product.name,
              item_category: product.category,
              price: product.price,
              quantity,
            },
          ],
        },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent)' }}>
              COMMANDE DIRECTE • PAIEMENT À LA LIVRAISON
            </span>
            <h2 style={{ fontSize: '1.35rem', marginTop: 4 }}>{product.name}</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Fermer">
            <X size={18} />
          </button>
        </div>

        {confirmation ? (
          <div className="alert-success">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <CheckCircle2 size={24} />
              <strong>Commande confirmée !</strong>
            </div>
            <p style={{ margin: '0 0 10px' }}>{confirmation.message}</p>
            <p style={{ margin: '0 0 6px', fontSize: '0.88rem' }}>
              Produit : {(confirmation.subtotal ?? confirmation.totalAmount).toLocaleString('fr-FR')} DA •
              Livraison : {(confirmation.deliveryFee ?? 0).toLocaleString('fr-FR')} DA
            </p>
            <p style={{ margin: '0 0 14px', fontWeight: 700 }}>
              Total à payer à la réception : {confirmation.totalAmount.toLocaleString('fr-FR')} DA
            </p>
            <button className="btn btn-primary" onClick={onClose} style={{ width: '100%' }}>
              Retour à la boutique
            </button>
          </div>
        ) : (
          <form className="form-grid" onSubmit={handleSubmit}>
            {error && <div className="alert-error">{error}</div>}

            <div className="form-row-2">
              <div className="field">
                <label htmlFor="customerName">Nom complet *</label>
                <input
                  id="customerName"
                  type="text"
                  placeholder="Ex. Amine Benali"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="phone">Téléphone (05/06/07) *</label>
                <input
                  id="phone"
                  type="tel"
                  placeholder="07XXXXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="field">
                <label htmlFor="wilaya">Wilaya *</label>
                <select
                  id="wilaya"
                  value={wilaya}
                  onChange={(e) => setWilaya(e.target.value)}
                >
                  {WILAYAS.map((w) => (
                    <option key={w} value={w}>
                      {w} ({getDeliveryFee(w)} DA)
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="quantity">Quantité *</label>
                <input
                  id="quantity"
                  type="number"
                  min={1}
                  max={Math.max(1, product.stock)}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="address">Adresse / Commune *</label>
              <input
                id="address"
                type="text"
                placeholder="Ex. Rue Didouche Mourad, Alger Centre"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="note">Note facultative</label>
              <textarea
                id="note"
                rows={2}
                placeholder="Couleur, horaire d'appel souhaité..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            <div className="total-box" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', fontWeight: 500, color: 'var(--ink-muted)' }}>
                <span>Sous-total ({quantity} × {product.price.toLocaleString('fr-FR')} DA)</span>
                <span>{subtotal.toLocaleString('fr-FR')} DA</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', fontWeight: 500, color: 'var(--ink-muted)' }}>
                <span>Livraison ({wilaya})</span>
                <span>{deliveryFee.toLocaleString('fr-FR')} DA</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 6, borderTop: '1px solid var(--border)' }}>
                <span>Total à payer</span>
                <span style={{ fontSize: '1.25rem', color: 'var(--accent-dark)' }}>
                  {total.toLocaleString('fr-FR')} DA
                </span>
              </div>
            </div>

            <button className="btn btn-primary" type="submit" disabled={submitting}>
              <ShoppingBag size={18} />
              {submitting ? 'Envoi en cours...' : 'Confirmer la commande'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
