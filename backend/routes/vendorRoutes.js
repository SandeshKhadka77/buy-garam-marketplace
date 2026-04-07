import express from 'express';
import { protect, vendor, admin } from '../middleware/auth.js';
import {
	getMyVendorProfile,
	upsertMyVendorProfile,
	getVendorPayouts,
	getVendorInventoryAlerts,
	getVendorNotifications,
	markVendorNotificationRead,
	markAllVendorNotificationsRead,
	getAdminStores,
	getAdminStoreInsights,
	updateAdminStoreStatus,
	getAdminPayouts,
	updateAdminPayoutStatus,
	getTopVendors,
} from '../controllers/vendorController.js';

const router = express.Router();

router.get('/top', getTopVendors);
router.route('/me').get(protect, vendor, getMyVendorProfile).put(protect, vendor, upsertMyVendorProfile);
router.get('/payouts', protect, vendor, getVendorPayouts);
router.get('/inventory-alerts', protect, vendor, getVendorInventoryAlerts);
router.get('/notifications', protect, vendor, getVendorNotifications);
router.put('/notifications/read-all', protect, vendor, markAllVendorNotificationsRead);
router.put('/notifications/:id/read', protect, vendor, markVendorNotificationRead);
router.get('/admin/stores', protect, admin, getAdminStores);
router.get('/admin/stores/:id/insights', protect, admin, getAdminStoreInsights);
router.put('/admin/stores/:id/status', protect, admin, updateAdminStoreStatus);
router.get('/admin/payouts', protect, admin, getAdminPayouts);
router.put('/admin/payouts/:id/status', protect, admin, updateAdminPayoutStatus);

export default router;

