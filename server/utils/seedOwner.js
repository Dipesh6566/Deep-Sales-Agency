import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";

// Load .env from server/.env
dotenv.config();

/**
 * One-time script to insert the Owner account directly into MongoDB.
 * Remember: Owner cannot register from the UI!
 *
 * Run with: npm run seed:owner (from inside the server/ folder)
 */
const seedOwner = async () => {
  await connectDB();

  const {
    SEED_OWNER_NAME,
    SEED_OWNER_EMAIL,
    SEED_OWNER_PHONE,
    SEED_OWNER_PASSWORD,
    SEED_OWNER_ADDRESS,
  } = process.env;

  if (!SEED_OWNER_EMAIL || !SEED_OWNER_PASSWORD) {
    console.error("Missing SEED_OWNER_EMAIL or SEED_OWNER_PASSWORD in .env");
    await mongoose.disconnect();
    process.exit(1);
  }

  const normalizedEmail = SEED_OWNER_EMAIL.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });

  if (existing) {
    console.log(`Owner already exists with email: ${normalizedEmail}`);
    await mongoose.disconnect();
    return;
  }

  const owner = await User.create({
    name: SEED_OWNER_NAME || "Owner",
    email: normalizedEmail,
    phone: SEED_OWNER_PHONE || "",
    password: SEED_OWNER_PASSWORD, // Automatically hashed by User.js pre("save") hook
    role: "owner",
    ownerAddress: SEED_OWNER_ADDRESS || "",
    authProvider: "local",
    isProfileComplete: true,
    isActive: true,
  });

  console.log(`Owner created successfully! ID: ${owner._id}, Email: ${owner.email}`);
  await mongoose.disconnect();
};

seedOwner().catch(async (err) => {
  console.error("Seed error:", err.message);
  await mongoose.disconnect();
  process.exit(1);
});
