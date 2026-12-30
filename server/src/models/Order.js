import mongoose from 'mongoose';

export const ORDER_STATUSES = ['nouvelle', 'confirmée', 'expédiée', 'livrée', 'annulée'];

const orderSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    unitPrice: { type: Number, required: true, min: 1 },
    quantity: { type: Number, required: true, min: 1, max: 50 },
    subtotal: { type: Number, required: true, min: 1 },
    deliveryFee: { type: Number, required: true, min: 0, default: 0 },
    totalAmount: { type: Number, required: true, min: 1 },

    customerName: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, required: true, trim: true },
    wilaya: { type: String, required: true, trim: true, maxlength: 80 },
    address: { type: String, required: true, trim: true, maxlength: 250 },
    note: { type: String, trim: true, maxlength: 300, default: '' },

    status: { type: String, enum: ORDER_STATUSES, default: 'nouvelle' },
    stockDeducted: { type: Boolean, default: false },
    telegramStatus: { type: String, enum: ['notifiée', 'non notifiée'], default: 'non notifiée' },
    telegramError: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Order', orderSchema);
