import mongoose from 'mongoose';

const payoutSchema = new mongoose.Schema(
  {
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
    },
    grossAmount: { type: Number, required: true },
    feeRate: { type: Number, required: true, default: 0.08 },
    feeAmount: { type: Number, required: true },
    netAmount: { type: Number, required: true },
    settlementDate: { type: Date, required: true, index: true },
    status: {
      type: String,
      enum: ['scheduled', 'released', 'on_hold'],
      default: 'scheduled',
      index: true,
    },
    releasedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

payoutSchema.index({ vendor: 1, order: 1 }, { unique: true });

export default mongoose.model('Payout', payoutSchema);

