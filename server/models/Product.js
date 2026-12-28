import mongoose from "mongoose";

/**
 * Product collection.
 * Pricing rules:
 *  - PPB: Pieces per box (e.g., 12)
 *  - CPB: Cost per box the shop pays the Owner (e.g., ₹120)
 *  - CPP: Cost per piece = CPB / PPB (e.g., ₹10)
 *  - MRP: Printed retail price per piece (e.g., ₹20)
 */
const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
    },
    photo: {
      type: String,
      default: "",
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // Links to the Supplier document in the User collection
      required: [true, "Supplier is required"],
    },
    companyName: {
      type: String,
      required: true,
      trim: true,
    },
    ppb: {
      type: Number,
      required: [true, "Pieces per box (PPB) is required"],
      min: [1, "PPB must be at least 1"],
    },
    cpb: {
      type: Number,
      required: [true, "Cost per box (CPB) is required"],
      min: [0, "CPB cannot be negative"],
    },
    cpp: {
      type: Number,
      required: true,
      min: [0, "CPP cannot be negative"],
    },
    mrp: {
      type: Number,
      required: [true, "MRP per piece is required"],
      min: [0, "MRP cannot be negative"],
    },
    stock: {
      type: Number,
      default: 0,
      min: [0, "Stock cannot be negative"], // Number of boxes in the godown
    },
    isActive: {
      type: Boolean,
      default: true, // Owner can deactivate a product without deleting order history
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true }, // Include virtual fields like `stockStatus` in JSON responses
    toObject: { virtuals: true },
  }
);

/**
 * Virtual field (not stored in DB, calculated automatically from `stock`).
 */
productSchema.virtual("stockStatus").get(function () {
  if (this.stock <= 0) return "Out of stock";
  if (this.stock < 100) return "Low stock";
  return "In stock";
});

/**
 * Keep CPP automatically in sync with CPB / PPB rounded to 2 decimal places.
 */
productSchema.pre("validate", function (next) {
  if (this.cpb != null && this.ppb > 0) {
    this.cpp = Math.round((this.cpb / this.ppb) * 100) / 100;
  }
  next();
});

const Product = mongoose.model("Product", productSchema);

export default Product;
