import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['inventory_low', 'sla_delay', 'payout_released', 'system'],
      default: 'system',
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false, index: true },
    meta: {
      key: { type: String, required: true },
      refId: { type: String, default: '' },
      data: { type: mongoose.Schema.Types.Mixed, default: {} },
    },
  },
  { timestamps: true }
);

notificationSchema.index({ vendor: 1, 'meta.key': 1 }, { unique: true });

export default mongoose.model('Notification', notificationSchema);

