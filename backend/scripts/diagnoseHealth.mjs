import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Product from '../models/Product.js';

dotenv.config();

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const totals = {
    totalProducts: await Product.countDocuments({}),
    activeProducts: await Product.countDocuments({ isActive: true }),
    approvedProducts: await Product.countDocuments({ listingStatus: 'Approved' }),
    pendingProducts: await Product.countDocuments({ listingStatus: 'Pending Review' }),
    draftProducts: await Product.countDocuments({ listingStatus: 'Draft' }),
    rejectedProducts: await Product.countDocuments({ listingStatus: 'Rejected' }),
    missingStatusProducts: await Product.countDocuments({
      $or: [
        { listingStatus: { $exists: false } },
        { listingStatus: null },
        { listingStatus: '' },
      ],
    }),
  };

  console.log(JSON.stringify({
    ok: true,
    db: {
      host: mongoose.connection.host,
      name: mongoose.connection.name,
      readyState: mongoose.connection.readyState,
    },
    totals,
  }, null, 2));

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error(JSON.stringify({ ok: false, error: error.message }, null, 2));
  try {
    await mongoose.disconnect();
  } catch {
    // no-op
  }
  process.exit(1);
});

