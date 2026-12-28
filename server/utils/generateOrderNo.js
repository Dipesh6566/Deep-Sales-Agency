import Counter from "../models/Counter.js";

/**
 * Atomically generates sequential human-readable order numbers.
 *
 * Examples:
 *  - generateOrderNumber("order", "ORD")   -> "ORD-1001", "ORD-1002", ...
 *  - generateOrderNumber("restock", "RST") -> "RST-1001", "RST-1002", ...
 *
 * Uses MongoDB's $inc + findOneAndUpdate so even two simultaneous orders
 * can NEVER get the same number.
 */
const generateOrderNumber = async (counterId, prefix) => {
  const counter = await Counter.findOneAndUpdate(
    { _id: counterId },
    { $inc: { seq: 1 } },
    {
      new: true, // Return the updated document AFTER incrementing
      upsert: true, // Create the counter document automatically if it doesn't exist yet
      setDefaultsOnInsert: true, // Start from schema default (1000), so first $inc produces 1001
    }
  );

  return `${prefix}-${counter.seq}`;
};

export default generateOrderNumber;
