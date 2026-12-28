import mongoose from "mongoose";

/**
 * MongoDB-backed Cart for each Customer.
 * Persists across browsers and devices (unlike localStorage).
 */
const cartItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    boxes: {
      type: Number,
      required: true,
      min: [1, "Must order at least 1 box"],
    },
  },
  { _id: false } // Each item doesn't need its own separate _id
);

const cartSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true, // One cart per customer
    },
    items: {
      type: [cartItemSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const Cart = mongoose.model("Cart", cartSchema);

export default Cart;
