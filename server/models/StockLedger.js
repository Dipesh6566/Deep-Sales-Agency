import mongoose from "mongoose";

/**
 * Append-only Stock Ledger (history).
 * Every single stock change creates a NEW record here.
 * Records are NEVER edited or deleted — mistakes are fixed by adding a new adjustment record.
 */
const stockLedgerSchema = new mongoose.Schema(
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
    change: {
      type: Number,
      required: true, // Positive for received/added (+100), negative for sold/damaged (-20)
    },
    reason: {
      type: String,
      required: [true, "Reason is required for every stock change"],
      trim: true,
    },
    stockAfter: {
      type: Number,
      required: true, // Exact inventory count immediately after this change
      min: 0,
    },
    madeBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    madeByName: {
      type: String,
      required: true,
    },
    // Optional link to the order or restock order that caused this change
    referenceType: {
      type: String,
      enum: ["order", "restock", "manual"],
      default: "manual",
    },
    referenceId: {
      type: String, // e.g., "ORD-1001" or "RST-1001"
      default: "",
    },
  },
  {
    timestamps: true, // createdAt is the exact date & time of the stock change
  }
);

stockLedgerSchema.index({ product: 1, createdAt: -1 });
stockLedgerSchema.index({ createdAt: -1 });

const StockLedger = mongoose.model("StockLedger", stockLedgerSchema);

export default StockLedger;
