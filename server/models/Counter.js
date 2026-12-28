import mongoose from "mongoose";

/**
 * Counter collection used to generate human-readable sequential IDs
 * such as ORD-1001 (customer orders) and RST-1001 (restock orders).
 *
 * Example document: { _id: "order", seq: 1001 }
 */
const counterSchema = new mongoose.Schema({
  _id: {
    type: String,
    required: true, // e.g., "order" or "restock"
  },
  seq: {
    type: Number,
    default: 1000, // First increment will produce 1001
  },
});

const Counter = mongoose.model("Counter", counterSchema);

export default Counter;
