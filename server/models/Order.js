import mongoose from "mongoose";

/**
 * Snapshot of each ordered product at the time the order was placed.
 * Why snapshot? If a Supplier edits the product's price or name later,
 * historical orders and totals remain accurate and unchanged.
 */
const orderItemSchema = new mongoose.Schema(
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
    boxes: {
      type: Number,
      required: true,
      min: [1, "Must order at least 1 box"],
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true, // e.g., ORD-1001
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Snapshot of delivery shop info at order time
    shopName: {
      type: String,
      required: true,
    },
    shopAddress: {
      type: String,
      required: true,
    },
    region: {
      type: String,
      enum: ["North", "South", "East", "West"],
      required: true,
    },
    items: {
      type: [orderItemSchema],
      validate: [(arr) => arr.length > 0, "Order must have at least one product"],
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
    amountCollected: {
      type: Number,
      default: 0, // Entered by Worker when marking Delivered
    },
    status: {
      type: String,
      enum: ["Pending", "Accepted", "On the way", "Delivered", "Rejected"],
      default: "Pending",
    },
    rejectionReason: {
      type: String,
      default: "",
    },
    assignedWorker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    acceptedAt: {
      type: Date,
      default: null,
    },
    dispatchedAt: {
      type: Date,
      default: null,
    },
    deliveredAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true, // createdAt serves as the order date
  }
);

// Helpful indexes for Owner search & filters (status, region, date, shop)
orderSchema.index({ status: 1, region: 1, createdAt: -1 });
orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ assignedWorker: 1, status: 1 });

const Order = mongoose.model("Order", orderSchema);

export default Order;
