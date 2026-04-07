import mongoose from 'mongoose';

const vendorSchema = mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User',
    },
    description: {
      type: String,
      required: true,
    },
    logo: {
      type: String,
      required: true,
    },
    contact: {
      phone: { type: String },
      email: { type: String, required: true, unique: true },
    },
    address: {
      street: { type: String },
      city: { type: String },
      postalCode: { type: String },
      country: { type: String },
    },
    business: {
      businessType: { type: String, default: '' },
      registrationNumber: { type: String, default: '' },
      taxId: { type: String, default: '' },
      establishedYear: { type: Number, default: null },
      bankAccountName: { type: String, default: '' },
      bankAccountNumber: { type: String, default: '' },
      bankName: { type: String, default: '' },
      returnWindowDays: { type: Number, default: 7 },
      shippingSlaHours: { type: Number, default: 24 },
    },
    isActive: {
      type: Boolean,
      required: true,
      default: false,
    },
    rating: {
      type: Number,
      required: true,
      default: 0,
    },
    numReviews: {
      type: Number,
      required: true,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

const Vendor = mongoose.model('Vendor', vendorSchema);

export default Vendor;

