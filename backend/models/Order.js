import mongoose from 'mongoose';
import { ORDER_STATUSES, NEPAL_PROVINCES } from '../config/constants.js';

const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: { type: String, required: true },
  image: { type: String, required: true },
  price: { type: Number, required: true },
  qty: { type: Number, required: true, min: 1 },
});

// Address subdocument schema for embedded shipping address in Order
const addressSchema = new mongoose.Schema({
  fullName: { type: String, required: true },
  phone: { type: String, required: true, match: [/^[0-9]{10}$/, 'Invalid phone number'] },
  province: { type: String, required: true, enum: NEPAL_PROVINCES },
  district: { type: String, default: '' },
  municipality: { type: String, default: '' },
  city: { type: String, required: true },
  area: { type: String, required: true },
  landmark: { type: String, default: '' },
});

// Main Order schema
const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    orderItems: { type: [orderItemSchema], validate: [(v) => v.length > 0, 'Order must have items'] },
    shippingAddress: { type: addressSchema, required: true },
    paymentMethod: { type: String, default: 'Cash on Delivery' },
    itemsPrice: { type: Number, required: true },
    shippingPrice: { type: Number, required: true, default: 0 },
    shippingQuote: {
      base: { type: Number, default: 0 },
      remoteSurcharge: { type: Number, default: 0 },
      codSurcharge: { type: Number, default: 0 },
      freeShippingApplied: { type: Boolean, default: false },
    },
    totalPrice: { type: Number, required: true },
    status: { type: String, enum: ORDER_STATUSES, default: 'Pending' },
    isPaid: { type: Boolean, default: false },
    paidAt: { type: Date },
    isDelivered: { type: Boolean, default: false },
    deliveredAt: { type: Date },
    returnRequest: {
      status: {
        type: String,
        enum: ['none', 'requested', 'approved', 'rejected', 'refunded'],
        default: 'none',
      },
      reason: { type: String, default: '' },
      requestedAt: { type: Date, default: null },
      resolvedAt: { type: Date, default: null },
      adminNote: { type: String, default: '' },
    },
    note: { type: String, default: '' },
  },
  { timestamps: true }
);

// Common query indexes for user order history and admin management views
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });

orderSchema.pre('save', function (next) {
  // Keep delivery flags/timestamps in sync when status is changed through any code path.
  if (this.status === 'Delivered' && !this.isDelivered) {
    this.isDelivered = true;
    this.deliveredAt = new Date();
  }
  next();
});

export default mongoose.model('Order', orderSchema);

