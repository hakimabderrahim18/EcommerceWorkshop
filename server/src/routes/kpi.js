import { Router } from 'express';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();
const TZ = 'Africa/Algiers';

function getAlgiersDayString(date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

router.get('/', requireAdmin, async (req, res) => {
  try {
    const daysParam = Number(req.query.days) === 30 ? 30 : 7;
    const now = new Date();
    const startDate = new Date(now.getTime() - (daysParam - 1) * 24 * 60 * 60 * 1000);
    startDate.setHours(0, 0, 0, 0);

    const periodFilter = { createdAt: { $gte: startDate } };

    const [ordersInPeriod, lowStockProducts] = await Promise.all([
      Order.find(periodFilter),
      Product.find({ stock: { $lte: 5 } }).sort({ stock: 1 }).limit(10),
    ]);

    const totalOrders = ordersInPeriod.length;
    const deliveredOrders = ordersInPeriod.filter((o) => o.status === 'livrée');
    const confirmedOrBeyond = ordersInPeriod.filter((o) =>
      ['confirmée', 'expédiée', 'livrée'].includes(o.status)
    );
    const cancelledOrders = ordersInPeriod.filter((o) => o.status === 'annulée');

    const revenue = deliveredOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const averageBasket = deliveredOrders.length > 0 ? Math.round(revenue / deliveredOrders.length) : 0;

    const confirmationRate =
      totalOrders > 0 ? Math.round((confirmedOrBeyond.length / totalOrders) * 100) : 0;
    const deliveryRate =
      totalOrders > 0 ? Math.round((deliveredOrders.length / totalOrders) * 100) : 0;
    const cancellationRate =
      totalOrders > 0 ? Math.round((cancelledOrders.length / totalOrders) * 100) : 0;

    // Ventes par jour (fuseau Africa/Algiers)
    const dailyMap = new Map();
    for (let i = daysParam - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = getAlgiersDayString(d);
      dailyMap.set(key, { date: key, commandes: 0, chiffreAffaires: 0 });
    }

    for (const o of ordersInPeriod) {
      const key = getAlgiersDayString(new Date(o.createdAt));
      if (dailyMap.has(key)) {
        const entry = dailyMap.get(key);
        entry.commandes += 1;
        if (o.status === 'livrée') {
          entry.chiffreAffaires += o.totalAmount;
        }
      }
    }

    // Top produits & Top wilayas (hors annulées)
    const validOrders = ordersInPeriod.filter((o) => o.status !== 'annulée');

    const productMap = new Map();
    const wilayaMap = new Map();

    for (const o of validOrders) {
      const pEntry = productMap.get(o.productName) || { name: o.productName, quantite: 0, ca: 0 };
      pEntry.quantite += o.quantity;
      if (o.status === 'livrée') pEntry.ca += o.totalAmount;
      productMap.set(o.productName, pEntry);

      const wEntry = wilayaMap.get(o.wilaya) || { wilaya: o.wilaya, commandes: 0 };
      wEntry.commandes += 1;
      wilayaMap.set(o.wilaya, wEntry);
    }

    const topProducts = [...productMap.values()]
      .sort((a, b) => b.quantite - a.quantite)
      .slice(0, 5);

    const topWilayas = [...wilayaMap.values()]
      .sort((a, b) => b.commandes - a.commandes)
      .slice(0, 6);

    res.json({
      days: daysParam,
      summary: {
        revenue,
        totalOrders,
        deliveredCount: deliveredOrders.length,
        averageBasket,
        confirmationRate,
        deliveryRate,
        cancellationRate,
      },
      salesByDay: [...dailyMap.values()],
      topProducts,
      topWilayas,
      lowStockProducts,
    });
  } catch (err) {
    res.status(500).json({ message: 'Erreur lors du calcul des KPI.', error: err.message });
  }
});

export default router;
