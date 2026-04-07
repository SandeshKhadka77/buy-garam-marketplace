import mongoose from 'mongoose';
import { PRODUCT_CATEGORIES, PRODUCT_SUBCATEGORIES } from '../config/constants.js';

const reviewSchema = new mongoose.Schema(
{
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true, maxlength: 500 },
},
{ timestamps: true }
);

// Main Product schema
const productSchema = new mongoose.Schema(
{
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'Vendor',
  },
  name: { type: String, required: true, trim: true },

  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    index: true
  },

  description: { type: String, required: true },

  coreFeatures: {
    type: [String],
    default: [],
  },

  availableColors: {
    type: [String],
    default: [],
  },

  price: { type: Number, required: true },

  comparePrice: { type: Number, default: 0 },

  images: {
    type: [String],
    validate: [(v) => v.length > 0, 'At least one image required']
  },

  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true,
  },

  subCategory: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    default: null,
  },

  brand: { type: String, required: true },

  variants: [
    {
      name: String, // e.g., 'Color'
      options: [
        {
          name: String, // e.g., 'Red'
          priceModifier: Number, // e.g., 100 (adds to base price)
          countInStock: Number,
        },
      ],
    },
  ],

  countInStock: { type: Number, default: 0 },

  reviews: [reviewSchema],

  rating: { type: Number, default: 0 },

  numReviews: { type: Number, default: 0 },

  isFeatured: { type: Boolean, default: false },

  isActive: { type: Boolean, default: true },

  listingStatus: {
    type: String,
    enum: ['Draft', 'Pending Review', 'Approved', 'Rejected'],
    default: 'Approved',
    index: true,
  },

  moderation: {
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    note: { type: String, default: '' },
    rejectionReason: { type: String, default: '' },
  },

  tags: [{ type: String }],

  // Flexible key/value attributes (e.g., color, size, storage) for category-specific filters.
  attributes: {
    type: Map,
    of: String,
    default: {},
  },

  sku: { type: String, unique: true, sparse: true }

},
{ timestamps: true }
);

// Common storefront/admin query indexes
productSchema.index({ isActive: 1, listingStatus: 1, category: 1, subCategory: 1, createdAt: -1 });
productSchema.index({ isActive: 1, listingStatus: 1, isFeatured: 1, createdAt: -1 });
productSchema.index({ isActive: 1, listingStatus: 1, rating: -1, numReviews: -1 });

/* AUTO GENERATE SLUG */

productSchema.pre('save', function (next) {

  if (!this.slug || this.isModified('name')) {

    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

  }

  next();
});

export default mongoose.model('Product', productSchema);
