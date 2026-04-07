import asyncHandler from 'express-async-handler';
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import User from '../models/User.js';
import Product from '../models/Product.js';
import {
  SHIPPING_CHARGE,
  ORDER_STATUSES,
  NEPAL_SHIPPING_MATRIX,
  REMOTE_DISTRICT_SURCHARGE,
  COD_SURCHARGE,
} from '../config/constants.js';
import { escapeRegex, paginate } from '../utils/queryHelpers.js';

const csvEscape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;

const quoteShipping = ({ itemsPrice = 0, shippingAddress = {}, paymentMethod = 'Cash on Delivery' }) => {
  const province = shippingAddress?.province || 'Bagmati Province';
  const district = String(shippingAddress?.district || '').toLowerCase();
  const city = String(shippingAddress?.city || shippingAddress?.municipality || '').toLowerCase();

  const base = Number(NEPAL_SHIPPING_MATRIX[province] || SHIPPING_CHARGE);
  const isValleyCore = ['kathmandu', 'lalitpur', 'bhaktapur'].some((k) => city.includes(k) || district.includes(k));
  const remoteSurcharge = isValleyCore ? 0 : REMOTE_DISTRICT_SURCHARGE;
  const codSurcharge = paymentMethod === 'Cash on Delivery' ? COD_SURCHARGE : 0;
  const shippingPrice = Math.max(60, base + remoteSurcharge + codSurcharge);

  return {
    shippingPrice,
    breakdown: {
      base,
      remoteSurcharge,
      codSurcharge,
      freeShippingApplied: false,
    },
  };
};

const buildAdminOrderFilter = async (query) => {
  const filter = {};

  if (query.status) filter.status = query.status;
  if (query.paid === 'true') filter.isPaid = true;
  if (query.paid === 'false') filter.isPaid = false;

  const createdAt = {};
  if (query.from) {
    const from = new Date(`${String(query.from).slice(0, 10)}T00:00:00.000Z`);
    if (!Number.isNaN(from.getTime())) createdAt.$gte = from;
  }
  if (query.to) {
    const to = new Date(`${String(query.to).slice(0, 10)}T23:59:59.999Z`);
    if (!Number.isNaN(to.getTime())) createdAt.$lte = to;
  }
  if (Object.keys(createdAt).length) filter.createdAt = createdAt;

  if (query.search) {
    const search = String(query.search).trim();
    const regex = new RegExp(escapeRegex(search), 'i');
    const or = [];

    // Allow direct order lookup from admin panel by Mongo id.
    if (mongoose.Types.ObjectId.isValid(search)) {
      or.push({ _id: search });
    }

    // Resolve matching users first, then filter orders by those user IDs.
    const users = await User.find({ $or: [{ name: regex }, { email: regex }] }).select('_id');
    if (users.length) {
      or.push({ user: { $in: users.map((u) => u._id) } });
    }

    // Prevent returning all records when nothing matches the search.
    if (!or.length) {
      filter._id = null;
    } else {
      filter.$or = or;
    }
  }

  return filter;
};

export const createOrder = asyncHandler(async (req, res) => {
  const { orderItems, shippingAddress, paymentMethod, note } = req.body;

  if (!orderItems?.length) {
    res.status(400);
    throw new Error('No order items provided');
  }

  const grouped = new Map();
  for (const item of orderItems) {
    const productId = String(item.product || '');
    const qty = Number(item.qty);

    if (!productId) {
      res.status(400);
      throw new Error('Each order item must include product id');
    }
    if (!Number.isInteger(qty) || qty < 1) {
      res.status(400);
      throw new Error('Each order item must include a valid quantity');
    }

    grouped.set(productId, (grouped.get(productId) || 0) + qty);
  }

  const productIds = Array.from(grouped.keys());
  const products = await Product.find({ _id: { $in: productIds }, isActive: true })
    .select('_id name price countInStock images');
  const productMap = new Map(products.map((p) => [p._id.toString(), p]));

  const normalizedItems = [];
  let itemsPrice = 0;

  for (const [productId, qty] of grouped.entries()) {
    const product = productMap.get(productId);

    if (!product) {
      res.status(400);
      throw new Error('One or more products are invalid or unavailable');
    }
    if (product.countInStock < qty) {
      res.status(400);
      throw new Error(`Insufficient stock for ${product.name}`);
    }

    const unitPrice = Number(product.price);
    itemsPrice += unitPrice * qty;
    normalizedItems.push({
      product: product._id,
      name: product.name,
      image: product.images?.[0] || '',
      price: unitPrice,
      qty,
    });
  }

  const normalizedCity = shippingAddress?.city || shippingAddress?.municipality || shippingAddress?.district || '';
  const normalizedShippingAddress = {
    ...shippingAddress,
    city: normalizedCity,
    district: shippingAddress?.district || normalizedCity || 'N/A',
  };

  const { shippingPrice, breakdown } = quoteShipping({
    itemsPrice,
    shippingAddress: normalizedShippingAddress,
    paymentMethod: paymentMethod || 'Cash on Delivery',
  });
  const totalPrice = itemsPrice + shippingPrice;

  const order = await Order.create({
    user: req.user._id,
    orderItems: normalizedItems,
    shippingAddress: normalizedShippingAddress,
    paymentMethod: paymentMethod || 'Cash on Delivery',
    itemsPrice,
    shippingPrice,
    totalPrice,
    note: note || '',
    shippingQuote: breakdown,
  });

  res.status(201).json(order);
});

export const getShippingQuote = asyncHandler(async (req, res) => {
  const { shippingAddress, itemsPrice, paymentMethod } = req.body || {};
  const normalizedCity = shippingAddress?.city || shippingAddress?.municipality || shippingAddress?.district || '';
  const normalizedAddress = {
    ...shippingAddress,
    city: normalizedCity,
    district: shippingAddress?.district || normalizedCity || 'N/A',
  };

  if (!normalizedAddress?.province || !normalizedAddress?.city) {
    res.status(400);
    throw new Error('Province and city/municipality are required for shipping quote');
  }

  const quote = quoteShipping({
    itemsPrice: Number(itemsPrice || 0),
    shippingAddress: normalizedAddress,
    paymentMethod: paymentMethod || 'Cash on Delivery',
  });

  res.json({
    ...quote,
  });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate({ ...req.query, limit: req.query.limit || 10 });

  const [orders, total] = await Promise.all([
    Order.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Order.countDocuments({ user: req.user._id }),
  ]);

  res.json({ orders, total, page, pages: Math.ceil(total / limit) });
});

export const getVendorOrders = asyncHandler(async (req, res) => {
  const vendorId = req.user.vendor;
  if (!vendorId) {
    res.status(403);
    throw new Error('User is not linked to a vendor profile');
  }

  const { page, limit, skip } = paginate({ ...req.query, limit: req.query.limit || 10 });

  const productFilter = { vendor: vendorId };
  if (req.query.search) {
    productFilter.name = new RegExp(escapeRegex(String(req.query.search)), 'i');
  }

  const products = await Product.find(productFilter).select('_id');
  const productIds = products.map((p) => p._id);

  if (!productIds.length) {
    return res.json({ orders: [], total: 0, page, pages: 0 });
  }

  const orderFilter = { 'orderItems.product': { $in: productIds } };
  if (req.query.status) {
    orderFilter.status = req.query.status;
  }

  const [orders, total] = await Promise.all([
    Order.find(orderFilter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Order.countDocuments(orderFilter),
  ]);

  const productSet = new Set(productIds.map(String));
  const normalized = orders.map((order) => {
    const vendorItems = order.orderItems.filter((item) => productSet.has(String(item.product)));
    const vendorItemsPrice = vendorItems.reduce((sum, item) => sum + (item.price * item.qty), 0);

    return {
      ...order.toObject(),
      vendorItems,
      vendorItemsPrice,
    };
  });

  res.json({ orders: normalized, total, page, pages: Math.ceil(total / limit) });
});

export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email');

  if (!order) { res.status(404); throw new Error('Order not found'); }

  const isOwner = order.user._id.toString() === req.user._id.toString();
  if (!isOwner && !req.user.isAdmin) {
    res.status(403);
    throw new Error('Not authorized');
  }

  res.json(order);
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) { res.status(404); throw new Error('Order not found'); }

  if (order.user.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('Not authorized');
  }

  if (!['Pending'].includes(order.status)) {
    res.status(400);
    throw new Error('Only pending orders can be cancelled');
  }

  order.status = 'Cancelled';
  await order.save();
  res.json(order);
});

export const requestOrderReturn = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  if (order.user.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('Not authorized');
  }

  if (order.status !== 'Delivered') {
    res.status(400);
    throw new Error('Returns can be requested only for delivered orders');
  }

  if (order.returnRequest?.status && order.returnRequest.status !== 'none') {
    res.status(400);
    throw new Error('Return request already exists for this order');
  }

  const reason = String(req.body?.reason || '').trim();
  if (!reason) {
    res.status(400);
    throw new Error('Return reason is required');
  }

  order.returnRequest = {
    status: 'requested',
    reason,
    requestedAt: new Date(),
    resolvedAt: null,
    adminNote: '',
  };

  await order.save();
  res.json({ message: 'Return request submitted', order });
});

export const getMyReturnRequests = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate({ ...req.query, limit: req.query.limit || 10 });
  const filter = {
    user: req.user._id,
    'returnRequest.status': { $in: ['requested', 'approved', 'rejected', 'refunded'] },
  };

  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);

  res.json({ orders, total, page, pages: Math.ceil(total / limit) });
});

export const getAdminReturnRequests = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate({ ...req.query, limit: req.query.limit || 15 });
  const statusFilter = String(req.query.returnStatus || '').trim();

  const filter = {
    'returnRequest.status': statusFilter
      ? statusFilter
      : { $in: ['requested', 'approved', 'rejected', 'refunded'] },
  };

  if (req.query.search) {
    const search = String(req.query.search).trim();
    const regex = new RegExp(escapeRegex(search), 'i');
    const or = [];

    if (mongoose.Types.ObjectId.isValid(search)) {
      or.push({ _id: search });
    }

    const users = await User.find({ $or: [{ name: regex }, { email: regex }] }).select('_id');
    if (users.length) {
      or.push({ user: { $in: users.map((u) => u._id) } });
    }

    if (!or.length) {
      filter._id = null;
    } else {
      filter.$or = or;
    }
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email')
      .sort({ 'returnRequest.requestedAt': -1, updatedAt: -1 })
      .skip(skip)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  res.json({ orders, total, page, pages: Math.ceil(total / limit) });
});

export const updateAdminReturnRequestStatus = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  if (!order.returnRequest || order.returnRequest.status === 'none') {
    res.status(400);
    throw new Error('No return request exists for this order');
  }

  const nextStatus = String(req.body?.status || '').trim();
  const adminNote = String(req.body?.adminNote || '').trim();
  const allowed = ['approved', 'rejected', 'refunded'];

  if (!allowed.includes(nextStatus)) {
    res.status(400);
    throw new Error(`Invalid return status. Allowed: ${allowed.join(', ')}`);
  }

  if (nextStatus === 'refunded' && order.returnRequest.status !== 'approved') {
    res.status(400);
    throw new Error('Return must be approved before marking as refunded');
  }

  order.returnRequest.status = nextStatus;
  order.returnRequest.adminNote = adminNote;
  order.returnRequest.resolvedAt = new Date();

  await order.save();

  res.json({ message: 'Return request updated', order });
});

// Admin
export const getAllOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate({ ...req.query, limit: req.query.limit || 15 });
  const filter = await buildAdminOrderFilter(req.query);

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  res.json({ orders, total, page, pages: Math.ceil(total / limit) });
});

export const exportOrdersCsv = asyncHandler(async (req, res) => {
  const filter = await buildAdminOrderFilter(req.query);

  const orders = await Order.find(filter)
    .populate('user', 'name email')
    .sort({ createdAt: -1 });

  const headers = [
    'Order ID',
    'Invoice',
    'Date',
    'Customer Name',
    'Customer Email',
    'Phone',
    'Province',
    'City',
    'Area',
    'Status',
    'Payment',
    'Items Price',
    'Shipping Price',
    'Total Price',
    'Items Count',
  ];

  const rows = orders.map((o) => [
    o._id,
    `INV-${String(o._id).slice(-8).toUpperCase()}`,
    o.createdAt ? new Date(o.createdAt).toISOString() : '',
    o.user?.name || '',
    o.user?.email || '',
    o.shippingAddress?.phone || '',
    o.shippingAddress?.province || '',
    o.shippingAddress?.city || '',
    o.shippingAddress?.area || '',
    o.status || '',
    o.isPaid ? 'Paid' : 'Pending',
    Number(o.itemsPrice || 0),
    Number(o.shippingPrice || 0),
    Number(o.totalPrice || 0),
    Array.isArray(o.orderItems) ? o.orderItems.length : 0,
  ]);

  const csv = [
    headers.map(csvEscape).join(','),
    ...rows.map((row) => row.map(csvEscape).join(',')),
  ].join('\n');

  const date = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename=orders-${date}.csv`);
  res.status(200).send(`\uFEFF${csv}`);
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const order = await Order.findById(req.params.id);

  if (!order) { res.status(404); throw new Error('Order not found'); }
  if (order.status === 'Cancelled') { res.status(400); throw new Error('Cannot update cancelled order'); }
  if (!ORDER_STATUSES.includes(status)) {
    res.status(400);
    throw new Error(`Invalid order status. Allowed: ${ORDER_STATUSES.join(', ')}`);
  }

  order.status = status;
  if (status === 'Delivered') {
    order.isPaid = true;
    if (!order.paidAt) order.paidAt = new Date();
  }

  const updated = await order.save();
  res.json(updated);
});

export const updateVendorOrderStatus = asyncHandler(async (req, res) => {
  const vendorId = req.user.vendor;
  if (!vendorId) {
    res.status(403);
    throw new Error('User is not linked to a vendor profile');
  }

  const { status } = req.body;
  const allowedStatuses = ['Processing', 'Shipped', 'Delivered'];

  if (!allowedStatuses.includes(status)) {
    res.status(400);
    throw new Error(`Invalid status for vendor update. Allowed: ${allowedStatuses.join(', ')}`);
  }

  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  const productIds = order.orderItems.map((item) => item.product);
  const hasVendorProducts = await Product.exists({ _id: { $in: productIds }, vendor: vendorId });
  if (!hasVendorProducts) {
    res.status(403);
    throw new Error('Not authorized to update this order');
  }

  if (order.status === 'Cancelled') {
    res.status(400);
    throw new Error('Cannot update cancelled order');
  }

  order.status = status;
  if (status === 'Delivered') {
    order.isPaid = true;
    if (!order.paidAt) order.paidAt = new Date();
  }

  const updated = await order.save();
  res.json(updated);
});

export const getOrderStats = asyncHandler(async (req, res) => {
  // One aggregation call returns dashboard totals, status distribution, and 7-day trend.
  const [stats] = await Order.aggregate([
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              totalOrders: { $sum: 1 },
              totalRevenue: { $sum: '$totalPrice' },
              paidRevenue: { $sum: { $cond: ['$isPaid', '$totalPrice', 0] } },
            },
          },
        ],
        byStatus: [
          { $group: { _id: '$status', count: { $sum: 1 } } },
          { $sort: { _id: 1 } },
        ],
        recentDays: [
          {
            $match: {
              createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
            },
          },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
              orders: { $sum: 1 },
              revenue: { $sum: '$totalPrice' },
            },
          },
          { $sort: { _id: 1 } },
        ],
      },
    },
  ]);

  res.json({
    ...stats.totals[0],
    byStatus: stats.byStatus,
    recentDays: stats.recentDays,
  });
});

