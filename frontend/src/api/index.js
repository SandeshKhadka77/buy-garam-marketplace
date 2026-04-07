import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const http = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

http.interceptors.request.use((config) => {
  // Keep API calls authenticated after refresh by reading persisted session data.
  const user = JSON.parse(localStorage.getItem('pg_user') || 'null');
  const token = user?.accessToken || user?.token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

http.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      // Token is invalid/expired: clear session and force a fresh login flow.
      localStorage.removeItem('pg_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

const extractError = (err) => err.response?.data?.message || 'Something went wrong';

// Auth
export const authApi = {
  login: (data) => http.post('/users/login', data),
  register: (data) => http.post('/users/register', data),
  forgotPassword: (data) => http.post('/users/forgot-password', data),
  resetPassword: (token, data) => http.patch(`/users/reset-password/${token}`, data),
  getProfile: () => http.get('/users/profile'),
  updateProfile: (data) => http.put('/users/profile', data),
};

// Products
export const productApi = {
  getAll: (params) => http.get('/products', { params }),
  getById: (id) => http.get(`/products/${id}`),
  getTop: () => http.get('/products/top'),
  getAdminAll: (params) => http.get('/products/admin/all', { params }),
  exportMissingSpecs: (params) => http.get('/products/admin/export/missing-specs', { params, responseType: 'blob' }),
  adminUpdate: (id, data) => http.put(`/products/admin/${id}`, data),
  moderateListing: (id, data) => http.put(`/products/admin/${id}/moderation`, data),
  getMyProducts: (params) => http.get('/products/my-products', { params }),
  quickUpdateMyOps: (id, data) => http.patch(`/products/my-products/${id}/ops`, data),
  bulkUpdateMyProducts: (data) => http.patch('/products/my-products/bulk', data),
  create: (data) => http.post('/products', data),
  update: (id, data) => http.put(`/products/${id}`, data),
  delete: (id) => http.delete(`/products/${id}`),
  createReview: (id, data) => http.post(`/products/${id}/reviews`, data),
};

// Orders
export const orderApi = {
  create: (data) => http.post('/orders', data),
  getShippingQuote: (data) => http.post('/orders/shipping-quote', data),
  getMine: (params) => http.get('/orders/mine', { params }),
  getMyReturns: (params) => http.get('/orders/returns/mine', { params }),
  getReturnRequests: (params) => http.get('/orders/returns', { params }),
  getVendorMine: (params) => http.get('/orders/vendor/mine', { params }),
  getById: (id) => http.get(`/orders/${id}`),
  cancel: (id) => http.put(`/orders/${id}/cancel`),
  requestReturn: (id, data) => http.put(`/orders/${id}/return-request`, data),
  updateReturnStatus: (id, data) => http.put(`/orders/returns/${id}/status`, data),
  getAll: (params) => http.get('/orders', { params }),
  exportAll: (params) => http.get('/orders/export', { params, responseType: 'blob' }),
  updateStatus: (id, status) => http.put(`/orders/${id}/status`, { status }),
  updateVendorStatus: (id, status) => http.put(`/orders/vendor/${id}/status`, { status }),
  getStats: () => http.get('/orders/stats'),
};

// Vendors
export const vendorApi = {
  getTop: (params) => http.get('/vendors/top', { params }),
  getMine: () => http.get('/vendors/me'),
  saveMine: (data) => http.put('/vendors/me', data),
  getPayouts: () => http.get('/vendors/payouts'),
  getInventoryAlerts: (params) => http.get('/vendors/inventory-alerts', { params }),
  getNotifications: (params) => http.get('/vendors/notifications', { params }),
  markNotificationRead: (id) => http.put(`/vendors/notifications/${id}/read`),
  markAllNotificationsRead: () => http.put('/vendors/notifications/read-all'),
};

// Vendor Governance (super admin)
export const vendorAdminApi = {
  getStores: (params) => http.get('/vendors/admin/stores', { params }),
  getStoreInsights: (id) => http.get(`/vendors/admin/stores/${id}/insights`),
  updateStoreStatus: (id, isActive) => http.put(`/vendors/admin/stores/${id}/status`, { isActive }),
  getPayouts: (params) => http.get('/vendors/admin/payouts', { params }),
  updatePayoutStatus: (id, status) => http.put(`/vendors/admin/payouts/${id}/status`, { status }),
};

// Users (admin)
export const userAdminApi = {
  getAll: (params) => http.get('/users', { params }),
  getById: (id) => http.get(`/users/${id}`),
  update: (id, data) => http.put(`/users/${id}`, data),
  delete: (id) => http.delete(`/users/${id}`),
};

// Categories
export const categoryApi = {
  getAll: (params) => http.get('/categories', { params }),
  getById: (id) => http.get(`/categories/${id}`),
  create: (data) => http.post('/categories', data),
  update: (id, data) => http.put(`/categories/${id}`, data),
  delete: (id) => http.delete(`/categories/${id}`),
};

// Locations (manual Nepal address dataset served by backend)
export const locationApi = {
  getProvinces: () => http.get('/locations/provinces'),
  getDistricts: (provinceId) => http.get(`/locations/districts/${provinceId}`),
  getMunicipalities: (districtId) => http.get(`/locations/municipalities/${districtId}`),
};

export { extractError };
export default http;

