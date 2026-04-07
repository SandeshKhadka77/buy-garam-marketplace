import express from 'express';
import {
  createOrder, getMyOrders, getOrderById, cancelOrder,
  getAllOrders, updateOrderStatus, getOrderStats, exportOrdersCsv,
  getVendorOrders, updateVendorOrderStatus,
  getShippingQuote, requestOrderReturn, getMyReturnRequests,
  getAdminReturnRequests, updateAdminReturnRequestStatus,
} from '../controllers/orderController.js';
import { protect, admin, vendor } from '../middleware/auth.js';

const router = express.Router();

router.route('/').post(protect, createOrder).get(protect, admin, getAllOrders);
router.post('/shipping-quote', protect, getShippingQuote);
router.get('/mine', protect, getMyOrders);
router.get('/returns/mine', protect, getMyReturnRequests);
router.get('/returns', protect, admin, getAdminReturnRequests);
router.get('/vendor/mine', protect, vendor, getVendorOrders);
router.get('/stats', protect, admin, getOrderStats);
router.get('/export', protect, admin, exportOrdersCsv);
router.put('/returns/:id/status', protect, admin, updateAdminReturnRequestStatus);
router.route('/:id').get(protect, getOrderById);
router.put('/:id/cancel', protect, cancelOrder);
router.put('/:id/return-request', protect, requestOrderReturn);
router.put('/:id/status', protect, admin, updateOrderStatus);
router.put('/vendor/:id/status', protect, vendor, updateVendorOrderStatus);

export default router;

