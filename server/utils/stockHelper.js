import Product from "../models/Product.js";
import StockLedger from "../models/StockLedger.js";

/**
 * Atomically updates a product's stock and appends a StockLedger entry.
 *
 * Why atomic?
 * If two customers' orders are accepted at the exact same moment and only 50 boxes remain,
 * MongoDB checks `stock: { $gte: required }` inside the database operation itself.
 * Stock can NEVER drop below zero.
 *
 * @param {Object} params
 * @param {string} params.productId     - Product ObjectId
 * @param {number} params.change        - Positive (+100) to add, negative (-20) to deduct
 * @param {string} params.reason        - Clear explanation stored in StockLedger
 * @param {Object} params.user          - User making the change ({ _id, name })
 * @param {string} params.referenceType - "order" | "restock" | "manual"
 * @param {string} params.referenceId   - e.g. "ORD-1001" or "RST-1001"
 */
export const adjustProductStock = async ({
  productId,
  change,
  reason,
  user,
  referenceType = "manual",
  referenceId = "",
}) => {
  if (typeof change !== "number" || Number.isNaN(change) || change === 0) {
    const err = new Error("Stock change must be a non-zero number");
    err.statusCode = 400;
    throw err;
  }

  // Build filter: if deducting stock, require enough stock to be available
  const filter = { _id: productId };
  
  if (change < 0) {
    filter.stock = { $gte: Math.abs(change) };
  }

  const updatedProduct = await Product.findOneAndUpdate(
    filter,
    { $inc: { stock: change } },
    { new: true }
  );

  if (!updatedProduct) {
    // Either the product doesn't exist or there wasn't enough stock
    const exists = await Product.findById(productId);
    if (!exists) {
      const err = new Error("Product not found");
      err.statusCode = 404;
      throw err;
    }
    const err = new Error(
      `Insufficient stock for ${exists.name}. Available: ${exists.stock}, requested deduction: ${Math.abs(change)}`
    );
    err.statusCode = 400;
    throw err;
  }

  // Write the permanent, append-only StockLedger record
  const ledgerEntry = await StockLedger.create({
    product: updatedProduct._id,
    productName: updatedProduct.name,
    change,
    reason,
    stockAfter: updatedProduct.stock,
    madeBy: user._id,
    madeByName: user.name,
    referenceType,
    referenceId,
  });

  return { product: updatedProduct, ledgerEntry };
};
