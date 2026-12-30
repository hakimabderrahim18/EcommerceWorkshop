import { Router } from 'express';
import Order, { ORDER_STATUSES } from '../models/Order.js';
import Product from '../models/Product.js';
import { requireAdmin } from '../middleware/auth.js';
import { orderLimiter } from '../middleware/rateLimiters.js';
import { sendOrderTelegramNotification } from '../services/telegram.js';
import { getDeliveryFee } from '../data/deliveryFees.js';

const router = Router();

const ALGERIAN_PHONE_REGEX = /^(05|06|07)\d{8}$/;

// POST /api/orders (public : créer une commande)
router.post('/', orderLimiter, async (req, res) => {
  try {
    const { productId, quantity, customerName, phone, wilaya, address, note } = req.body || {};

    if (!productId || !customerName || !phone || !wilaya || !address) {
      return res.status(400).json({ message: 'Veuillez remplir tous les champs obligatoires.' });
    }

    const cleanPhone = String(phone).replace(/[\s.-]/g, '');
    if (!ALGERIAN_PHONE_REGEX.test(cleanPhone)) {
      return res.status(400).json({
        message: 'Numéro de téléphone invalide. Utilisez un format algérien à 10 chiffres (05, 06 ou 07).',
      });
    }

    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
      return res.status(400).json({ message: 'La quantité doit être comprise entre 1 et 50.' });
    }

    const product = await Product.findById(productId);
    if (!product || !product.active) {
      return res.status(404).json({ message: 'Ce produit est introuvable ou indisponible.' });
    }

    if (product.stock < qty) {
      return res.status(400).json({
        message:
          product.stock === 0
            ? 'Ce produit est actuellement en rupture de stock.'
            : `Stock insuffisant : il reste seulement ${product.stock} unité(s).`,
      });
    }

    // Calcul du sous-total, livraison et total strictement côté serveur
    const subtotal = product.price * qty;
    const deliveryFee = getDeliveryFee(String(wilaya).trim());
    const totalAmount = subtotal + deliveryFee;

    const order = await Order.create({
      productId: product._id,
      productName: product.name,
      unitPrice: product.price,
      quantity: qty,
      subtotal,
      deliveryFee,
      totalAmount,
      customerName: String(customerName).trim(),
      phone: cleanPhone,
      wilaya: String(wilaya).trim(),
      address: String(address).trim(),
      note: note ? String(note).trim() : '',
      status: 'nouvelle',
      stockDeducted: false,
    });

    // Envoi Telegram (ne bloque jamais l'enregistrement si Telegram échoue)
    const tgResult = await sendOrderTelegramNotification(order);
    if (tgResult.ok) {
      order.telegramStatus = 'notifiée';
      order.telegramError = '';
    } else {
      order.telegramStatus = 'non notifiée';
      order.telegramError = tgResult.error || 'Échec inconnu';
    }
    await order.save();

    res.status(201).json({
      message: 'Votre commande a bien été enregistrée ! Nous vous appellerons très vite pour confirmer.',
      orderId: order._id,
      subtotal: order.subtotal,
      deliveryFee: order.deliveryFee,
      totalAmount: order.totalAmount,
      telegramStatus: order.telegramStatus,
    });
  } catch (err) {
    res.status(500).json({ message: 'Erreur lors de la création de la commande.', error: err.message });
  }
});

// GET /api/orders (admin : liste avec recherche et filtre par statut)
router.get('/', requireAdmin, async (req, res) => {
  try {
    const { status = '', search = '' } = req.query;
    const filter = {};

    if (status && status !== 'toutes' && ORDER_STATUSES.includes(status)) {
      filter.status = status;
    }

    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { customerName: regex },
        { phone: regex },
        { wilaya: regex },
        { productName: regex },
      ];
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(300);
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: 'Erreur lors du chargement des commandes.', error: err.message });
  }
});

// PATCH /api/orders/:id/status (admin : changer statut + gestion stock)
router.patch('/:id/status', requireAdmin, async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Statut de commande invalide.' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Commande introuvable.' });
    }

    const needsStockDeduction = ['confirmée', 'expédiée', 'livrée'].includes(status);

    // Déduire le stock à la confirmation (ou passage direct vers expédiée/livrée)
    if (needsStockDeduction && !order.stockDeducted) {
      const updatedProduct = await Product.findOneAndUpdate(
        { _id: order.productId, stock: { $gte: order.quantity } },
        { $inc: { stock: -order.quantity } },
        { new: true }
      );
      if (!updatedProduct) {
        return res.status(400).json({
          message: 'Stock insuffisant pour confirmer cette commande.',
        });
      }
      order.stockDeducted = true;
    }

    // Restaurer le stock en cas d'annulation si le stock avait été déduit
    if (status === 'annulée' && order.stockDeducted) {
      await Product.findByIdAndUpdate(order.productId, {
        $inc: { stock: order.quantity },
      });
      order.stockDeducted = false;
    }

    order.status = status;
    await order.save();

    res.json(order);
  } catch (err) {
    res.status(500).json({ message: 'Erreur lors de la mise à jour du statut.', error: err.message });
  }
});

export default router;
