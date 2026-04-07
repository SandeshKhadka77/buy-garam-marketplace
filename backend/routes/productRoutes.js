import express from 'express';
import {
  getProducts, getProductById, getProductBySlug, createProduct,
  updateProduct, deleteProduct, createReview, getTopProducts, getAdminProducts,
  getMyProducts, exportAdminMissingSpecsCsv, adminUpdateProduct, moderateProductListing,
  quickUpdateMyProductOps, bulkUpdateMyProducts,
} from '../controllers/productController.js';
import { protect, admin, vendor } from '../middleware/auth.js';
import { productRules, validate } from '../middleware/validate.js';
import upload from '../config/upload.js';

const router = express.Router();

router.get('/top', getTopProducts);
router.get('/admin/all', protect, admin, getAdminProducts);
router.get('/admin/export/missing-specs', protect, admin, exportAdminMissingSpecsCsv);
router.put('/admin/:id', protect, admin, adminUpdateProduct);
router.put('/admin/:id/moderation', protect, admin, moderateProductListing);
router.get('/my-products', protect, vendor, getMyProducts);
router.patch('/my-products/bulk', protect, vendor, bulkUpdateMyProducts);
router.patch('/my-products/:id/ops', protect, vendor, quickUpdateMyProductOps);
router.get('/slug/:slug', getProductBySlug);

// Updated to use upload.array() for multiple images
router.route('/')
  .get(getProducts)
  .post(protect, vendor, upload.array('images', 10), productRules, validate, createProduct);

router.route('/:id')
  .get(getProductById)
  .put(protect, vendor, upload.array('images', 10), productRules, validate, updateProduct)
  .delete(protect, vendor, deleteProduct);

router.post('/:id/reviews', protect, createReview);

export default router;
