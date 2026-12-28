import mongoose from "mongoose";

/**
 * Snapshot of each product requested in a RestockOrder from the Owner to a Supplier.
 */
const restockItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    productName: {
      type: String,
      required: true,
    },
    companyName: {
      type: String,
      required: true,
    },
    cpb: {
      type: Number,
      required: true,
    },
    ppb: {
      type: Number,
      required: true,
    },
    orderedBoxes: {
      type: Number,
      required: true,
      min: [1, "Must order at least 1 box"],
    },
    receivedBoxes: {
      type: Number,
      default: 0, // Filled by Owner on "Confirm Received"
      min: 0,
    },
  },
  { _id: false }
);

const restockOrderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true, // e.g., RST-1001
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // The Owner
      required: true,
    },
    items: {
      type: [restockItemSchema],
      validate: [(arr) => arr.length > 0, "Restock order must have at least one product"],
    },
    totalBoxes: {
      type: Number,
      required: true,
      min: 1,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ["Pending", "Accepted", "In transit", "Delivered"],
      default: "Pending",
    },
    deliveryDate: {
      type: Date,
      default: null, // Set automatically when Supplier marks Delivered
    },
    // One-time lock so stock can NEVER be added twice for the same restock order
    isConfirmed: {
      type: Boolean,
      default: false,
    },
    confirmedAt: {
      type: Date,
      default: null,
    },
    confirmedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

restockOrderSchema.index({ supplier: 1, createdAt: -1 });
restockOrderSchema.index({ status: 1, isConfirmed: 1 });

const RestockOrder = mongoose.model("RestockOrder", restockOrderSchema);

export default RestockOrder;
