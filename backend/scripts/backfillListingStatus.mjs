import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Product from '../models/Product.js';

dotenv.config();

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const result = await Product.updateMany(
    {
      $or: [
        { listingStatus: { $exists: false } },
        { listingStatus: null },
        { listingStatus: '' },
      ],
    },
    {
      $set: { listingStatus: 'Approved' },
    }
  );

  const counts = {
    total: await Product.countDocuments({}),
    approved: await Product.countDocuments({ listingStatus: 'Approved' }),
    missing: await Product.countDocuments({
      $or: [
        { listingStatus: { $exists: false } },
        { listingStatus: null },
        { listingStatus: '' },
      ],
    }),
  };

  console.log(JSON.stringify({ modifiedCount: result.modifiedCount, counts }, null, 2));
  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error(error.message);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore disconnect errors
  }
  process.exit(1);
});

