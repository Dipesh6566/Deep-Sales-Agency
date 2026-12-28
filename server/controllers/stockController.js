import RestockOrder from "../models/RestockOrder.js";
import Product from "../models/Product.js";
import StockLedger from "../models/StockLedger.js";
import generateOrderNumber from "../utils/generateOrderNo.js";
import { adjustProductStock } from "../utils/stockHelper.js";

// Valid forward-only progression for Supplier restock orders
const STATUS_ORDER = ["Pending", "Accepted", "In transit", "Delivered"];

/**
 * @route   POST /api/stock/restock-orders
 * @desc    Owner creates a restock order sent to a Supplier
 * @access  Owner only
 */
export const createRestockOrder = async (req, res, next) => {
  try {
    // Accept either { items: [{ productId, boxes }] } OR { productId, boxes } for single-product restock
    const rawItems = Array.isArray(req.body.items)
      ? req.body.items
      : [{ productId: req.body.productId, boxes: req.body.boxes }];

    if (rawItems.length === 0 || !rawItems[0].productId) {
      return res.status(400).json({
        success: false,
        message: "At least one product and quantity is required.",
      });
    }

    const orderItems = [];
    let supplierId = null;
    let totalBoxes = 0;
    let totalAmount = 0;

    for (const entry of rawItems) {
      const qty = Number(entry.boxes);
      if (!entry.productId || Number.isNaN(qty) || qty < 1) {
        return res.status(400).json({
          success: false,
          message: "Each restock item must have a valid product and at least 1 box.",
        });
      }

      const product = await Product.findById(entry.productId);
      if (!product) {
        return res.status(404).json({ success: false, message: "Product not found." });
      }

      if (!supplierId) {
        supplierId = product.supplier.toString();
      } else if (supplierId !== product.supplier.toString()) {
        return res.status(400).json({
          success: false,
          message: "All products in one restock order must belong to the same supplier.",
        });
      }

      orderItems.push({
        product: product._id,
        productName: product.name,
        companyName: product.companyName,
        cpb: product.cpb,
        ppb: product.ppb,
        orderedBoxes: qty,
        receivedBoxes: 0,
      });

      totalBoxes += qty;
      totalAmount += qty * product.cpb;
    }

    const orderNumber = await generateOrderNumber("restock", "RST");

    const restockOrder = await RestockOrder.create({
      orderNumber,
      supplier: supplierId,
      createdBy: req.user._id,
      items: orderItems,
      totalBoxes,
      totalAmount: Math.round(totalAmount * 100) / 100,
      status: "Pending",
      isConfirmed: false,
    });

    res.status(201).json({
      success: true,
      message: `Restock order ${orderNumber} sent to supplier.`,
      restockOrder,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/stock/restock-orders
 * @desc    List restock orders (Owner sees all; Supplier sees only their own)
 * @access  Owner, Supplier
 */
export const getRestockOrders = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.user.role === "supplier") {
      filter.supplier = req.user._id;
    }
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const [orders, total] = await Promise.all([
      RestockOrder.find(filter)
        .populate("supplier", "name companyName phone email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      RestockOrder.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      orders,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/stock/restock-orders/:id
 * @desc    Get single restock order details (with Supplier ownership check)
 * @access  Owner, owning Supplier
 */
export const getRestockOrderById = async (req, res, next) => {
  try {
    const order = await RestockOrder.findById(req.params.id).populate(
      "supplier",
      "name companyName phone email companyDistrict"
    );

    if (!order) {
      return res.status(404).json({ success: false, message: "Restock order not found." });
    }

    if (
      req.user.role === "supplier" &&
      order.supplier._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }

    res.status(200).json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/stock/restock-orders/:id/status
 * @desc    Supplier updates restock order status forward (Pending -> Accepted -> In transit -> Delivered)
 *          Cannot revert backwards once Delivered!
 * @access  Supplier only (owning supplier)
 */
export const updateRestockStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!STATUS_ORDER.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${STATUS_ORDER.join(", ")}.`,
      });
    }

    const order = await RestockOrder.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: "Restock order not found." });
    }

    if (order.supplier.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }

    if (order.status === "Delivered" || order.isConfirmed) {
      return res.status(400).json({
        success: false,
        message: "This restock order is already Delivered and locked.",
      });
    }

    const currentIdx = STATUS_ORDER.indexOf(order.status);
    const nextIdx = STATUS_ORDER.indexOf(status);

    if (nextIdx <= currentIdx) {
      return res.status(400).json({
        success: false,
        message: `Cannot move status from "${order.status}" back to "${status}".`,
      });
    }

    order.status = status;
    if (status === "Delivered") {
      order.deliveryDate = new Date();
    }
    await order.save();

    res.status(200).json({
      success: true,
      message: `Restock order ${order.orderNumber} updated to "${status}".`,
      order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/stock/restock-orders/:id/confirm-received
 * @desc    Owner confirms actual boxes received on a Delivered restock order.
 *          Uses an atomic lock (`isConfirmed: false -> true`) so stock can NEVER be added twice.
 * @access  Owner only
 */
export const confirmRestockReceived = async (req, res, next) => {
  try {
    const { receivedItems } = req.body; // [{ productId, receivedBoxes }]

    if (!Array.isArray(receivedItems) || receivedItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please enter the received box quantities.",
      });
    }

    // Atomically lock this restock order so simultaneous clicks cannot double-add stock
    const order = await RestockOrder.findOneAndUpdate(
      { _id: req.params.id, status: "Delivered", isConfirmed: false },
      {
        $set: {
          isConfirmed: true,
          confirmedAt: new Date(),
          confirmedBy: req.user._id,
        },
      },
      { new: true }
    );

    if (!order) {
      const existing = await RestockOrder.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: "Restock order not found." });
      }
      if (existing.isConfirmed) {
        return res.status(400).json({
          success: false,
          message: "This restock order has already been confirmed.",
        });
      }
      return res.status(400).json({
        success: false,
        message: "Only Delivered restock orders can be confirmed received.",
      });
    }

    // Update each item's receivedBoxes and add stock + ledger entry
    for (const item of order.items) {
      const match = receivedItems.find(
        (r) => r.productId?.toString() === item.product.toString()
      );
      const qtyReceived = match ? Number(match.receivedBoxes) : item.orderedBoxes;

      if (Number.isNaN(qtyReceived) || qtyReceived < 0) {
        continue;
      }

      item.receivedBoxes = qtyReceived;

      if (qtyReceived > 0) {
        await adjustProductStock({
          productId: item.product,
          change: qtyReceived,
          reason: `Received from Restock ${order.orderNumber} (ordered ${item.orderedBoxes})`,
          user: req.user,
          referenceType: "restock",
          referenceId: order.orderNumber,
        });
      }
    }

    await order.save();

    res.status(200).json({
      success: true,
      message: `Stock updated and ${order.orderNumber} confirmed!`,
      order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/stock/ledger
 * @desc    Append-only stock history ledger (paginated, filterable by productId)
 * @access  Owner only
 */
export const getStockLedger = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.productId) {
      filter.product = req.query.productId;
    }

    const [entries, total] = await Promise.all([
      StockLedger.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      StockLedger.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      entries,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/stock/adjust
 * @desc    Owner manually adjusts stock (e.g., -2 damaged boxes or count correction)
 * @access  Owner only
 */
export const manualAdjustStock = async (req, res, next) => {
  try {
    const { productId, change, reason } = req.body;
    const numericChange = Number(change);

    if (!productId || !reason?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Product and reason are required for stock adjustment.",
      });
    }

    const result = await adjustProductStock({
      productId,
      change: numericChange,
      reason: reason.trim(),
      user: req.user,
      referenceType: "manual",
    });

    res.status(201).json({
      success: true,
      message: `Stock adjusted (${numericChange > 0 ? `+${numericChange}` : numericChange}).`,
      product: result.product,
      ledgerEntry: result.ledgerEntry,
    });
  } catch (error) {
    next(error);
  }
};
