import asyncHandler from 'express-async-handler';
import Vendor from '../models/Vendor.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Payout from '../models/Payout.js';
import Notification from '../models/Notification.js';
import { paginate } from '../utils/queryHelpers.js';

const FEE_RATE = 0.08;
const SETTLEMENT_DAYS = 7;
const FORECAST_DAYS = 30;

const round2 = (n) => Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;

const vendorProductContext = async (vendorId) => {
  const products = await Product.find({ vendor: vendorId }).select('_id name countInStock price brand isActive').lean();
  return {
    products,
    productIds: products.map((p) => p._id),
    productSet: new Set(products.map((p) => String(p._id))),
  };
};

const createNotificationsIfMissing = async (vendorId, userId, entries) => {
  if (!entries.length) return;

  const keys = entries.map((entry) => entry.meta.key);
  const existing = await Notification.find({ vendor: vendorId, 'meta.key': { $in: keys } }).select('meta.key').lean();
  const existingKeys = new Set(existing.map((item) => item.meta.key));

  const toCreate = entries
    .filter((entry) => !existingKeys.has(entry.meta.key))
    .map((entry) => ({ ...entry, vendor: vendorId, user: userId }));

  if (toCreate.length) {
    await Notification.insertMany(toCreate, { ordered: false });
  }
};

const generateSlaDelayNotifications = async ({ vendorId, userId, shippingSlaHours, productIds }) => {
  if (!productIds.length) return;

  const cutoff = new Date(Date.now() - Number(shippingSlaHours || 24) * 60 * 60 * 1000);
  const delayedOrders = await Order.find({
    status: { $in: ['Pending', 'Processing'] },
    createdAt: { $lte: cutoff },
    'orderItems.product': { $in: productIds },
  })
    .select('_id status createdAt')
    .lean();

  await createNotificationsIfMissing(
    vendorId,
    userId,
    delayedOrders.map((order) => ({
      type: 'sla_delay',
      title: 'Dispatch SLA at risk',
      message: `Order #${String(order._id).slice(-8).toUpperCase()} is delayed beyond your shipping SLA.`,
      meta: {
        key: `sla_delay:${order._id}`,
        refId: String(order._id),
        data: { orderId: String(order._id), status: order.status },
      },
    }))
  );
};

const toObjectId = (value) => value;

const buildCompletion = (vendor) => {
  const checks = [
    vendor?.name,
    vendor?.description,
    vendor?.logo,
    vendor?.contact?.email,
    vendor?.contact?.phone,
    vendor?.address?.city,
    vendor?.business?.businessType,
    vendor?.business?.registrationNumber,
    vendor?.business?.taxId,
    vendor?.business?.bankAccountName,
    vendor?.business?.bankAccountNumber,
  ];

  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
};

export const getMyVendorProfile = asyncHandler(async (req, res) => {
  if (req.user.role !== 'vendor') {
    res.status(403);
    throw new Error('Vendor access required');
  }

  let vendor = null;
  if (req.user.vendor) {
    vendor = await Vendor.findById(req.user.vendor);
  }

  if (!vendor) {
    return res.json({
      exists: false,
      profileCompletion: 0,
      profile: {
        name: '',
        description: '',
        logo: '',
        contact: {
          phone: req.user.phone || '',
          email: req.user.email || '',
        },
        address: {
          street: '',
          city: '',
          postalCode: '',
          country: 'Nepal',
        },
        business: {
          businessType: '',
          registrationNumber: '',
          taxId: '',
          establishedYear: '',
          bankAccountName: '',
          bankAccountNumber: '',
          bankName: '',
          returnWindowDays: 7,
          shippingSlaHours: 24,
        },
      },
    });
  }

  const productCount = await Product.countDocuments({ vendor: vendor._id, isActive: true });

  res.json({
    exists: true,
    profileCompletion: buildCompletion(vendor),
    productCount,
    profile: vendor,
  });
});

export const upsertMyVendorProfile = asyncHandler(async (req, res) => {
  if (req.user.role !== 'vendor') {
    res.status(403);
    throw new Error('Vendor access required');
  }

  const payload = req.body || {};
  let vendor = null;

  if (req.user.vendor) {
    vendor = await Vendor.findById(req.user.vendor);
  }

  if (!vendor) {
    vendor = await Vendor.create({
      user: req.user._id,
      name: payload.name || req.user.name,
      description: payload.description || 'Trusted seller on Buy Garam',
      logo: payload.logo || '/uploads/products/test.txt',
      contact: {
        phone: payload.contact?.phone || req.user.phone || '',
        email: payload.contact?.email || req.user.email,
      },
      address: {
        street: payload.address?.street || '',
        city: payload.address?.city || '',
        postalCode: payload.address?.postalCode || '',
        country: payload.address?.country || 'Nepal',
      },
      business: {
        businessType: payload.business?.businessType || '',
        registrationNumber: payload.business?.registrationNumber || '',
        taxId: payload.business?.taxId || '',
        establishedYear: payload.business?.establishedYear || null,
        bankAccountName: payload.business?.bankAccountName || '',
        bankAccountNumber: payload.business?.bankAccountNumber || '',
        bankName: payload.business?.bankName || '',
        returnWindowDays: payload.business?.returnWindowDays || 7,
        shippingSlaHours: payload.business?.shippingSlaHours || 24,
      },
      isActive: true,
    });

    req.user.vendor = vendor._id;
    await req.user.save();
  } else {
    vendor.name = payload.name ?? vendor.name;
    vendor.description = payload.description ?? vendor.description;
    vendor.logo = payload.logo ?? vendor.logo;

    vendor.contact = {
      phone: payload.contact?.phone ?? vendor.contact?.phone,
      email: payload.contact?.email ?? vendor.contact?.email,
    };

    vendor.address = {
      street: payload.address?.street ?? vendor.address?.street,
      city: payload.address?.city ?? vendor.address?.city,
      postalCode: payload.address?.postalCode ?? vendor.address?.postalCode,
      country: payload.address?.country ?? vendor.address?.country,
    };

    vendor.business = {
      businessType: payload.business?.businessType ?? vendor.business?.businessType,
      registrationNumber: payload.business?.registrationNumber ?? vendor.business?.registrationNumber,
      taxId: payload.business?.taxId ?? vendor.business?.taxId,
      establishedYear: payload.business?.establishedYear ?? vendor.business?.establishedYear,
      bankAccountName: payload.business?.bankAccountName ?? vendor.business?.bankAccountName,
      bankAccountNumber: payload.business?.bankAccountNumber ?? vendor.business?.bankAccountNumber,
      bankName: payload.business?.bankName ?? vendor.business?.bankName,
      returnWindowDays: payload.business?.returnWindowDays ?? vendor.business?.returnWindowDays,
      shippingSlaHours: payload.business?.shippingSlaHours ?? vendor.business?.shippingSlaHours,
    };

    vendor.isActive = true;
    await vendor.save();
  }

  res.json({
    message: 'Vendor profile saved successfully',
    profileCompletion: buildCompletion(vendor),
    profile: vendor,
  });
});

export const getVendorPayouts = asyncHandler(async (req, res) => {
  const vendorId = req.user.vendor;
  if (!vendorId) {
    res.status(403);
    throw new Error('User is not linked to a vendor profile');
  }

  const { productIds, productSet } = await vendorProductContext(vendorId);
  if (!productIds.length) {
    return res.json({ payouts: [], summary: { gross: 0, fees: 0, net: 0, pending: 0 } });
  }

  const eligibleOrders = await Order.find({
    status: 'Delivered',
    isPaid: true,
    'orderItems.product': { $in: productIds },
  })
    .select('_id paidAt deliveredAt createdAt orderItems')
    .lean();

  const existing = await Payout.find({ vendor: vendorId, order: { $in: eligibleOrders.map((o) => o._id) } })
    .select('order')
    .lean();
  const existingOrderIds = new Set(existing.map((item) => String(item.order)));

  const toCreate = [];
  for (const order of eligibleOrders) {
    if (existingOrderIds.has(String(order._id))) continue;

    const gross = round2(
      (order.orderItems || []).reduce((sum, item) => {
        if (!productSet.has(String(item.product))) return sum;
        return sum + Number(item.price || 0) * Number(item.qty || 0);
      }, 0)
    );

    if (gross <= 0) continue;

    const feeAmount = round2(gross * FEE_RATE);
    const netAmount = round2(gross - feeAmount);
    const baseDate = new Date(order.paidAt || order.deliveredAt || order.createdAt || Date.now());
    const settlementDate = new Date(baseDate.getTime() + SETTLEMENT_DAYS * 24 * 60 * 60 * 1000);

    toCreate.push({
      vendor: vendorId,
      order: order._id,
      grossAmount: gross,
      feeRate: FEE_RATE,
      feeAmount,
      netAmount,
      settlementDate,
      status: 'scheduled',
    });
  }

  if (toCreate.length) {
    await Payout.insertMany(toCreate, { ordered: false });
  }

  const due = await Payout.find({ vendor: vendorId, status: 'scheduled', settlementDate: { $lte: new Date() } }).lean();
  if (due.length) {
    await Payout.updateMany(
      { _id: { $in: due.map((item) => item._id) } },
      { $set: { status: 'released', releasedAt: new Date() } }
    );

    await createNotificationsIfMissing(
      vendorId,
      req.user._id,
      due.map((item) => ({
        type: 'payout_released',
        title: 'Payout released',
        message: `Settlement ${round2(item.netAmount)} has been released for order #${String(item.order).slice(-8).toUpperCase()}.`,
        meta: {
          key: `payout_released:${item._id}`,
          refId: String(item._id),
          data: { payoutId: String(item._id), orderId: String(item.order), netAmount: item.netAmount },
        },
      }))
    );
  }

  const payouts = await Payout.find({ vendor: vendorId })
    .populate('order', 'createdAt status')
    .sort({ createdAt: -1 })
    .lean();

  const summary = payouts.reduce(
    (acc, item) => {
      acc.gross += Number(item.grossAmount || 0);
      acc.fees += Number(item.feeAmount || 0);
      acc.net += Number(item.netAmount || 0);
      if (item.status !== 'released') acc.pending += Number(item.netAmount || 0);
      return acc;
    },
    { gross: 0, fees: 0, net: 0, pending: 0 }
  );

  res.json({ payouts, summary: Object.fromEntries(Object.entries(summary).map(([k, v]) => [k, round2(v)])) });
});

export const getVendorInventoryAlerts = asyncHandler(async (req, res) => {
  const vendorId = req.user.vendor;
  if (!vendorId) {
    res.status(403);
    throw new Error('User is not linked to a vendor profile');
  }

  const threshold = Number(req.query.threshold || 5);
  const { products, productIds } = await vendorProductContext(vendorId);

  if (!productIds.length) {
    return res.json({ alerts: [], summary: { totalAlerts: 0, critical: 0 } });
  }

  const fromDate = new Date(Date.now() - FORECAST_DAYS * 24 * 60 * 60 * 1000);
  const sales = await Order.aggregate([
    {
      $match: {
        status: { $ne: 'Cancelled' },
        createdAt: { $gte: fromDate },
        'orderItems.product': { $in: productIds },
      },
    },
    { $unwind: '$orderItems' },
    { $match: { 'orderItems.product': { $in: productIds } } },
    {
      $group: {
        _id: '$orderItems.product',
        soldQty: { $sum: '$orderItems.qty' },
      },
    },
  ]);

  const soldMap = new Map(sales.map((entry) => [String(entry._id), Number(entry.soldQty || 0)]));

  const alerts = products
    .map((product) => {
      const sold30 = soldMap.get(String(product._id)) || 0;
      const avgDailySales = sold30 / FORECAST_DAYS;
      const stock = Number(product.countInStock || 0);
      const daysUntilStockout = avgDailySales > 0 ? round2(stock / avgDailySales) : null;

      let risk = 'normal';
      if (stock === 0) risk = 'out';
      else if (stock <= 2 || (daysUntilStockout !== null && daysUntilStockout <= 7)) risk = 'critical';
      else if (stock <= threshold || (daysUntilStockout !== null && daysUntilStockout <= 14)) risk = 'low';

      return {
        ...product,
        sold30,
        avgDailySales: round2(avgDailySales),
        daysUntilStockout,
        risk,
      };
    })
    .filter((product) => product.risk !== 'normal')
    .sort((a, b) => {
      const rank = { out: 0, critical: 1, low: 2 };
      return rank[a.risk] - rank[b.risk];
    });

  const criticalAlerts = alerts.filter((item) => item.risk === 'out' || item.risk === 'critical');
  await createNotificationsIfMissing(
    vendorId,
    req.user._id,
    criticalAlerts.map((item) => ({
      type: 'inventory_low',
      title: 'Inventory risk detected',
      message: `${item.name} is ${item.risk === 'out' ? 'out of stock' : 'at critical stock level'}.`,
      meta: {
        key: `inventory_low:${item._id}`,
        refId: String(item._id),
        data: { productId: String(item._id), risk: item.risk },
      },
    }))
  );

  res.json({
    alerts,
    summary: {
      totalAlerts: alerts.length,
      critical: criticalAlerts.length,
    },
  });
});

export const getVendorNotifications = asyncHandler(async (req, res) => {
  const vendorId = req.user.vendor;
  if (!vendorId) {
    res.status(403);
    throw new Error('User is not linked to a vendor profile');
  }

  const vendorProfile = await Vendor.findById(vendorId).select('business.shippingSlaHours');
  const { productIds } = await vendorProductContext(vendorId);

  await generateSlaDelayNotifications({
    vendorId,
    userId: req.user._id,
    shippingSlaHours: vendorProfile?.business?.shippingSlaHours || 24,
    productIds,
  });

  const { page, limit, skip } = paginate({ ...req.query, limit: req.query.limit || 20 });

  const [notifications, total, unread] = await Promise.all([
    Notification.find({ vendor: vendorId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Notification.countDocuments({ vendor: vendorId }),
    Notification.countDocuments({ vendor: vendorId, isRead: false }),
  ]);

  res.json({ notifications, total, unread, page, pages: Math.ceil(total / limit) });
});

export const markVendorNotificationRead = asyncHandler(async (req, res) => {
  const vendorId = req.user.vendor;
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, vendor: vendorId },
    { $set: { isRead: true } },
    { new: true }
  ).lean();

  if (!notification) {
    res.status(404);
    throw new Error('Notification not found');
  }

  res.json({ notification });
});

export const markAllVendorNotificationsRead = asyncHandler(async (req, res) => {
  const vendorId = req.user.vendor;
  await Notification.updateMany({ vendor: vendorId, isRead: false }, { $set: { isRead: true } });
  res.json({ message: 'All notifications marked as read' });
});

export const getTopVendors = asyncHandler(async (req, res) => {
  const limit = Math.min(12, Math.max(1, Number(req.query.limit || 6)));
  const mode = String(req.query.mode || 'best').toLowerCase();

  const sort = mode === 'fastest'
    ? { 'business.shippingSlaHours': 1, rating: -1, numReviews: -1 }
    : { rating: -1, numReviews: -1, createdAt: -1 };

  const vendors = await Vendor.find({ isActive: true })
    .select('name logo description rating numReviews address.city business.shippingSlaHours')
    .sort(sort)
    .limit(limit)
    .lean();

  const vendorIds = vendors.map((vendor) => vendor._id);
  const productCounts = await Product.aggregate([
    { $match: { vendor: { $in: vendorIds }, isActive: true } },
    { $group: { _id: '$vendor', count: { $sum: 1 } } },
  ]);
  const productMap = new Map(productCounts.map((row) => [String(row._id), row.count]));

  res.json({
    vendors: vendors.map((vendor) => ({
      ...vendor,
      activeProducts: productMap.get(String(vendor._id)) || 0,
      city: vendor.address?.city || 'Nepal',
      shippingSlaHours: vendor.business?.shippingSlaHours || 24,
    })),
  });
});

export const getAdminStores = asyncHandler(async (req, res) => {
  const { page, limit } = paginate({ ...req.query, limit: req.query.limit || 20 });
  const search = String(req.query.search || '').trim();
  const onlyActive = req.query.active;
  const riskLevel = String(req.query.riskLevel || '').trim();
  const sortBy = String(req.query.sort || 'newest').trim();

  const filter = {};
  if (onlyActive === 'true') filter.isActive = true;
  if (onlyActive === 'false') filter.isActive = false;
  if (search) {
    filter.$or = [
      { name: new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') },
      { 'contact.email': new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') },
      { 'contact.phone': new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') },
    ];
  }

  const storesRaw = await Vendor.find(filter)
    .populate('user', 'name email isActive createdAt')
    .sort({ createdAt: -1 });

  const vendorIds = storesRaw.map((store) => store._id);
  const [productCounts, listingStatusAgg, orderSignalsAgg] = await Promise.all([
    Product.aggregate([
      { $match: { vendor: { $in: vendorIds }, isActive: true } },
      { $group: { _id: '$vendor', count: { $sum: 1 } } },
    ]),
    Product.aggregate([
      { $match: { vendor: { $in: vendorIds } } },
      {
        $group: {
          _id: '$vendor',
          totalListings: { $sum: 1 },
          rejectedListings: {
            $sum: {
              $cond: [{ $eq: ['$listingStatus', 'Rejected'] }, 1, 0],
            },
          },
        },
      },
    ]),
    Order.aggregate([
      { $match: { 'orderItems.product': { $exists: true, $ne: [] } } },
      { $unwind: '$orderItems' },
      {
        $lookup: {
          from: 'products',
          localField: 'orderItems.product',
          foreignField: '_id',
          as: 'productDoc',
        },
      },
      { $unwind: '$productDoc' },
      { $match: { 'productDoc.vendor': { $in: vendorIds } } },
      {
        $group: {
          _id: {
            vendor: '$productDoc.vendor',
            order: '$_id',
          },
          status: { $first: '$status' },
          returnStatus: { $first: '$returnRequest.status' },
        },
      },
      {
        $group: {
          _id: '$_id.vendor',
          totalOrders: { $sum: 1 },
          cancelledOrders: {
            $sum: {
              $cond: [{ $eq: ['$status', 'Cancelled'] }, 1, 0],
            },
          },
          returnRequests: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $ne: ['$returnStatus', null] },
                    { $ne: ['$returnStatus', 'none'] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
  ]);

  const countMap = new Map(productCounts.map((item) => [String(item._id), item.count]));
  const listingMap = new Map(listingStatusAgg.map((item) => [String(item._id), item]));
  const orderSignalsMap = new Map(orderSignalsAgg.map((item) => [String(item._id), item]));

  const toPct = (v) => round2((Number(v || 0) * 100));

  const buildRisk = (storeId) => {
    const key = String(storeId);
    const listing = listingMap.get(key) || { totalListings: 0, rejectedListings: 0 };
    const orders = orderSignalsMap.get(key) || { totalOrders: 0, cancelledOrders: 0, returnRequests: 0 };

    const totalOrders = Number(orders.totalOrders || 0);
    const cancelledOrders = Number(orders.cancelledOrders || 0);
    const returnRequests = Number(orders.returnRequests || 0);
    const totalListings = Number(listing.totalListings || 0);
    const rejectedListings = Number(listing.rejectedListings || 0);

    const cancelledRate = totalOrders ? cancelledOrders / totalOrders : 0;
    const returnRate = totalOrders ? returnRequests / totalOrders : 0;
    const rejectedListingRate = totalListings ? rejectedListings / totalListings : 0;

    const rawScore = (cancelledRate * 40) + (returnRate * 35) + (rejectedListingRate * 25);
    const score = Math.max(0, Math.min(100, round2(rawScore * 100)));

    let level = 'Low';
    if (score >= 45) level = 'High';
    else if (score >= 20) level = 'Medium';

    const reasons = [];
    if (cancelledRate >= 0.15) reasons.push(`High cancellations (${toPct(cancelledRate)}%)`);
    if (returnRate >= 0.12) reasons.push(`High returns (${toPct(returnRate)}%)`);
    if (rejectedListingRate >= 0.2) reasons.push(`Listing compliance issues (${toPct(rejectedListingRate)}% rejected)`);
    if (reasons.length === 0) reasons.push('No elevated risk signals');

    let recommendedAction = 'Continue routine monitoring.';
    if (level === 'High') {
      recommendedAction = 'Open compliance case, freeze promotion, and review seller operations immediately.';
    } else if (level === 'Medium') {
      recommendedAction = 'Issue warning and monitor returns/cancellations for the next 7 days.';
    }

    return {
      score,
      level,
      signals: {
        totalOrders,
        cancelledRate: toPct(cancelledRate),
        returnRate: toPct(returnRate),
        rejectedListingRate: toPct(rejectedListingRate),
      },
      reasons,
      recommendedAction,
    };
  };

  let stores = storesRaw.map((store) => ({
    ...store.toObject(),
    profileCompletion: buildCompletion(store),
    activeProducts: countMap.get(String(store._id)) || 0,
    risk: buildRisk(store._id),
  }));

  if (riskLevel && ['Low', 'Medium', 'High'].includes(riskLevel)) {
    stores = stores.filter((store) => store.risk?.level === riskLevel);
  }

  if (sortBy === 'risk_desc') {
    stores.sort((a, b) => {
      const scoreGap = Number(b.risk?.score || 0) - Number(a.risk?.score || 0);
      if (scoreGap !== 0) return scoreGap;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  } else if (sortBy === 'risk_asc') {
    stores.sort((a, b) => {
      const scoreGap = Number(a.risk?.score || 0) - Number(b.risk?.score || 0);
      if (scoreGap !== 0) return scoreGap;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }

  const aggregateStores = stores;
  const total = aggregateStores.length;
  const skip = (page - 1) * limit;
  stores = aggregateStores.slice(skip, skip + limit);

  const summary = {
    totalStores: total,
    activeStores: aggregateStores.filter((store) => store.isActive).length,
    pendingSetup: aggregateStores.filter((store) => store.profileCompletion < 80).length,
    highRiskStores: aggregateStores.filter((store) => store.risk?.level === 'High').length,
  };

  res.json({ stores, total, page, pages: Math.ceil(total / limit), summary });
});

export const getAdminStoreInsights = asyncHandler(async (req, res) => {
  const store = await Vendor.findById(req.params.id)
    .populate('user', 'name email createdAt')
    .lean();

  if (!store) {
    res.status(404);
    throw new Error('Store not found');
  }

  const products = await Product.find({ vendor: store._id })
    .select('_id name price countInStock isActive listingStatus rating numReviews')
    .lean();

  const productIds = products.map((product) => product._id);
  const activeProducts = products.filter((product) => product.isActive).length;
  const approvedProducts = products.filter((product) => product.listingStatus === 'Approved').length;
  const pendingListings = products.filter((product) => product.listingStatus === 'Pending Review').length;
  const rejectedListings = products.filter((product) => product.listingStatus === 'Rejected').length;

  if (!productIds.length) {
    return res.json({
      store: {
        ...store,
        profileCompletion: buildCompletion(store),
      },
      metrics: {
        totalOrders: 0,
        paidOrders: 0,
        deliveredOrders: 0,
        cancelledOrders: 0,
        returnRequests: 0,
        grossRevenue: 0,
        deliveredRevenue: 0,
        estimatedNetIncome: 0,
        avgOrderValue: 0,
        activeProducts,
        approvedProducts,
        pendingListings,
        rejectedListings,
      },
      topProducts: [],
      recentOrders: [],
    });
  }

  const orderItemsByStore = await Order.aggregate([
    { $match: { 'orderItems.product': { $in: productIds } } },
    { $unwind: '$orderItems' },
    { $match: { 'orderItems.product': { $in: productIds } } },
    {
      $group: {
        _id: '$_id',
        createdAt: { $first: '$createdAt' },
        status: { $first: '$status' },
        isPaid: { $first: '$isPaid' },
        returnStatus: { $first: '$returnRequest.status' },
        revenue: { $sum: { $multiply: ['$orderItems.price', '$orderItems.qty'] } },
        itemsCount: { $sum: '$orderItems.qty' },
      },
    },
    { $sort: { createdAt: -1 } },
  ]);

  const topProducts = await Order.aggregate([
    { $match: { 'orderItems.product': { $in: productIds }, status: { $ne: 'Cancelled' } } },
    { $unwind: '$orderItems' },
    { $match: { 'orderItems.product': { $in: productIds } } },
    {
      $group: {
        _id: '$orderItems.product',
        qtySold: { $sum: '$orderItems.qty' },
        revenue: { $sum: { $multiply: ['$orderItems.price', '$orderItems.qty'] } },
      },
    },
    { $sort: { revenue: -1, qtySold: -1 } },
    { $limit: 5 },
    {
      $lookup: {
        from: 'products',
        localField: '_id',
        foreignField: '_id',
        as: 'product',
      },
    },
    { $unwind: '$product' },
    {
      $project: {
        _id: 1,
        qtySold: 1,
        revenue: { $round: ['$revenue', 2] },
        name: '$product.name',
        listingStatus: '$product.listingStatus',
      },
    },
  ]);

  const totalOrders = orderItemsByStore.length;
  const paidOrders = orderItemsByStore.filter((order) => order.isPaid).length;
  const deliveredOrders = orderItemsByStore.filter((order) => order.status === 'Delivered').length;
  const cancelledOrders = orderItemsByStore.filter((order) => order.status === 'Cancelled').length;
  const returnRequests = orderItemsByStore.filter((order) => order.returnStatus && order.returnStatus !== 'none').length;

  const grossRevenue = round2(
    orderItemsByStore
      .filter((order) => order.status !== 'Cancelled')
      .reduce((sum, order) => sum + Number(order.revenue || 0), 0)
  );

  const deliveredRevenue = round2(
    orderItemsByStore
      .filter((order) => order.status === 'Delivered' && order.isPaid)
      .reduce((sum, order) => sum + Number(order.revenue || 0), 0)
  );

  const avgOrderValue = round2(totalOrders ? grossRevenue / totalOrders : 0);
  const estimatedNetIncome = round2(deliveredRevenue * (1 - FEE_RATE));

  const recentOrders = orderItemsByStore.slice(0, 8).map((order) => ({
    orderId: String(order._id),
    createdAt: order.createdAt,
    status: order.status,
    isPaid: order.isPaid,
    returnStatus: order.returnStatus || 'none',
    revenue: round2(order.revenue),
    itemsCount: Number(order.itemsCount || 0),
  }));

  res.json({
    store: {
      ...store,
      profileCompletion: buildCompletion(store),
    },
    metrics: {
      totalOrders,
      paidOrders,
      deliveredOrders,
      cancelledOrders,
      returnRequests,
      grossRevenue,
      deliveredRevenue,
      estimatedNetIncome,
      avgOrderValue,
      activeProducts,
      approvedProducts,
      pendingListings,
      rejectedListings,
    },
    topProducts,
    recentOrders,
  });
});

export const updateAdminStoreStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body;
  const store = await Vendor.findById(req.params.id);

  if (!store) {
    res.status(404);
    throw new Error('Store not found');
  }

  store.isActive = Boolean(isActive);
  await store.save();

  res.json({ message: 'Store status updated', store });
});

export const getAdminPayouts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate({ ...req.query, limit: req.query.limit || 20 });
  const status = String(req.query.status || '').trim();

  const filter = {};
  if (status) filter.status = status;

  const [payouts, total] = await Promise.all([
    Payout.find(filter)
      .populate('vendor', 'name contact.email')
      .populate('order', 'createdAt status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Payout.countDocuments(filter),
  ]);

  const summaryRaw = await Payout.aggregate([
    { $match: filter },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        gross: { $sum: '$grossAmount' },
        fees: { $sum: '$feeAmount' },
        net: { $sum: '$netAmount' },
      },
    },
  ]);

  const summary = summaryRaw.reduce(
    (acc, row) => {
      acc.byStatus[row._id] = row.count;
      acc.gross += Number(row.gross || 0);
      acc.fees += Number(row.fees || 0);
      acc.net += Number(row.net || 0);
      return acc;
    },
    { byStatus: {}, gross: 0, fees: 0, net: 0 }
  );

  res.json({ payouts, total, page, pages: Math.ceil(total / limit), summary });
});

export const updateAdminPayoutStatus = asyncHandler(async (req, res) => {
  const payout = await Payout.findById(req.params.id);
  if (!payout) {
    res.status(404);
    throw new Error('Payout not found');
  }

  const status = String(req.body.status || '').trim();
  const allowed = ['scheduled', 'released', 'on_hold'];
  if (!allowed.includes(status)) {
    res.status(400);
    throw new Error(`Invalid payout status. Allowed: ${allowed.join(', ')}`);
  }

  payout.status = status;
  payout.releasedAt = status === 'released' ? new Date() : null;
  await payout.save();

  if (status === 'released') {
    const vendor = await Vendor.findById(payout.vendor).select('user');
    if (vendor?.user) {
      await Notification.updateOne(
        { vendor: payout.vendor, 'meta.key': `payout_released:${payout._id}` },
        {
          $setOnInsert: {
            user: toObjectId(vendor.user),
            vendor: payout.vendor,
            type: 'payout_released',
            title: 'Payout released by admin',
            message: `Payout ${round2(payout.netAmount)} has been approved and released.`,
            isRead: false,
            meta: {
              key: `payout_released:${payout._id}`,
              refId: String(payout._id),
              data: { payoutId: String(payout._id), orderId: String(payout.order), netAmount: payout.netAmount },
            },
          },
        },
        { upsert: true }
      );
    }
  }

  res.json({ message: 'Payout status updated', payout });
});

