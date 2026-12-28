import Order from "../models/Order.js";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import generateOrderNumber from "../utils/generateOrderNo.js";
import { adjustProductStock } from "../utils/stockHelper.js";

/**
 * @route   POST /api/orders
 * @desc    Customer places a Pending order from their MongoDB Cart
 * @access  Customer only
 */
export const placeOrder = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ customer: req.user._id }).populate("items.product");

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty.",
      });
    }

    const orderItems = [];
    let totalBoxes = 0;
    let totalAmount = 0;

    for (const item of cart.items) {
      const product = item.product;
      if (!product || !product.isActive) {
        return res.status(400).json({
          success: false,
          message: "One of the products in your cart is no longer available.",
        });
      }

      if (item.boxes > product.stock) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${product.name}. Only ${product.stock} boxes available.`,
        });
      }

      // Snapshot product name, company & prices at order time
      orderItems.push({
        product: product._id,
        productName: product.name,
        companyName: product.companyName,
        cpb: product.cpb,
        ppb: product.ppb,
        boxes: item.boxes,
      });

      totalBoxes += item.boxes;
      totalAmount += item.boxes * product.cpb;
    }

    const orderNumber = await generateOrderNumber("order", "ORD");

    const order = await Order.create({
      orderNumber,
      customer: req.user._id,
      shopName: req.user.shopName,
      shopAddress: req.user.shopAddress,
      region: req.user.region,
      items: orderItems,
      totalBoxes,
      totalAmount: Math.round(totalAmount * 100) / 100,
      status: "Pending",
    });

    // Empty the customer's cart after order creation
    cart.items = [];
    await cart.save();

    res.status(201).json({
      success: true,
      message: `Order ${orderNumber} placed successfully!`,
      order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/orders
 * @desc    Role-aware orders list with combinable filters & pagination
 *          - Owner: filters ?status, ?region, ?date (YYYY-MM-DD), ?shop
 *          - Worker: only assigned orders (?history=true for Delivered only)
 *          - Customer: only their own orders
 * @access  Owner, Worker, Customer
 */
export const getOrders = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const skip = (page - 1) * limit;

    const filter = {};

    if (req.user.role === "customer") {
      filter.customer = req.user._id;
    } else if (req.user.role === "worker") {
      filter.assignedWorker = req.user._id;
      if (req.query.history === "true") {
        filter.status = "Delivered";
      } else {
        filter.status = { $in: ["Accepted", "On the way"] };
      }
    } else if (req.user.role === "owner") {
      if (req.query.status) filter.status = req.query.status;
      if (req.query.region) filter.region = req.query.region;
      if (req.query.shop?.trim()) {
        filter.shopName = new RegExp(req.query.shop.trim(), "i");
      }
      if (req.query.date) {
        const start = new Date(`${req.query.date}T00:00:00.000Z`);
        const end = new Date(`${req.query.date}T23:59:59.999Z`);
        if (!Number.isNaN(start.getTime())) {
          filter.createdAt = { $gte: start, $lte: end };
        }
      }
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate("customer", "name phone email shopName shopAddress region")
        .populate("assignedWorker", "name phone region")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments(filter),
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
 * @route   GET /api/orders/:id
 * @desc    Get single order details (with ownership checks)
 * @access  Owner, assigned Worker, owning Customer
 */
export const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("customer", "name phone email shopName shopAddress region")
      .populate("assignedWorker", "name phone region");

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    // Ownership checks
    if (
      req.user.role === "customer" &&
      order.customer._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }

    if (
      req.user.role === "worker" &&
      (!order.assignedWorker ||
        order.assignedWorker._id.toString() !== req.user._id.toString())
    ) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }

    res.status(200).json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/orders/:id/accept
 * @desc    Owner accepts a Pending order -> atomically checks & deducts stock + writes StockLedger
 *          If any item fails stock check, previously deducted items in this order are rolled back.
 * @access  Owner only
 */
export const acceptOrder = async (req, res, next) => {
  const deducted = [];
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    if (order.status !== "Pending") {
      return res.status(400).json({
        success: false,
        message: `Cannot accept order with status "${order.status}".`,
      });
    }

    // Optional worker assignment right when accepting
    const { workerId } = req.body;
    if (workerId) {
      const worker = await User.findOne({ _id: workerId, role: "worker", isActive: true });
      if (!worker) {
        return res.status(400).json({
          success: false,
          message: "Selected worker is invalid or deactivated.",
        });
      }
      order.assignedWorker = worker._id;
    }

    // Atomically deduct stock for each item and write StockLedger entries
    for (const item of order.items) {
      await adjustProductStock({
        productId: item.product,
        change: -item.boxes,
        reason: `Sold via Order ${order.orderNumber} (${order.shopName})`,
        user: req.user,
        referenceType: "order",
        referenceId: order.orderNumber,
      });
      deducted.push(item);
    }

    order.status = "Accepted";
    order.acceptedAt = new Date();
    await order.save();

    const populated = await Order.findById(order._id)
      .populate("customer", "name phone email shopName shopAddress region")
      .populate("assignedWorker", "name phone region");

    res.status(200).json({
      success: true,
      message: `Order ${order.orderNumber} accepted and stock updated.`,
      order: populated,
    });
  } catch (error) {
    // Rollback any partial stock deductions if a later item didn't have enough stock
    for (const item of deducted) {
      await adjustProductStock({
        productId: item.product,
        change: item.boxes,
        reason: `Rollback: failed accept for order`,
        user: req.user,
        referenceType: "manual",
      }).catch(() => {});
    }
    next(error);
  }
};

/**
 * @route   PATCH /api/orders/:id/reject
 * @desc    Owner rejects/cancels a Pending order
 * @access  Owner only
 */
export const rejectOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    if (order.status !== "Pending") {
      return res.status(400).json({
        success: false,
        message: "Only Pending orders can be rejected.",
      });
    }

    order.status = "Rejected";
    order.rejectionReason = req.body.reason?.trim() || "Rejected by Owner";
    await order.save();

    res.status(200).json({
      success: true,
      message: `Order ${order.orderNumber} rejected.`,
      order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/orders/:id/assign-worker
 * @desc    Owner assigns or reassigns an active Worker (allowed until order is "On the way")
 * @access  Owner only
 */
export const assignWorker = async (req, res, next) => {
  try {
    const { workerId } = req.body;
    if (!workerId) {
      return res.status(400).json({ success: false, message: "workerId is required." });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    if (order.status !== "Accepted") {
      return res.status(400).json({
        success: false,
        message: "Worker can only be assigned or reassigned while order is Accepted.",
      });
    }

    const worker = await User.findOne({ _id: workerId, role: "worker", isActive: true });
    if (!worker) {
      return res.status(400).json({
        success: false,
        message: "Selected worker is invalid or deactivated.",
      });
    }

    order.assignedWorker = worker._id;
    await order.save();

    const populated = await Order.findById(order._id)
      .populate("customer", "name phone email shopName shopAddress region")
      .populate("assignedWorker", "name phone region");

    res.status(200).json({
      success: true,
      message: `Worker ${worker.name} assigned to ${order.orderNumber}.`,
      order: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/orders/:id/start-delivery
 * @desc    Assigned Worker presses "Accept Delivery" -> status becomes "On the way"
 * @access  Worker only (assigned worker)
 */
export const startDelivery = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    if (
      !order.assignedWorker ||
      order.assignedWorker.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not assigned to this order.",
      });
    }

    if (order.status !== "Accepted") {
      return res.status(400).json({
        success: false,
        message: `Cannot start delivery for order with status "${order.status}".`,
      });
    }

    order.status = "On the way";
    order.dispatchedAt = new Date();
    await order.save();

    res.status(200).json({
      success: true,
      message: `Order ${order.orderNumber} is now On the way.`,
      order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/orders/:id/deliver
 * @desc    Assigned Worker presses "Mark Delivered" and enters amount collected
 * @access  Worker only (assigned worker)
 */
export const markDelivered = async (req, res, next) => {
  try {
    const amount = Number(req.body.amountCollected);
    if (Number.isNaN(amount) || amount < 0) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid amount collected.",
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    if (
      !order.assignedWorker ||
      order.assignedWorker.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not assigned to this order.",
      });
    }

    if (order.status !== "On the way") {
      return res.status(400).json({
        success: false,
        message: `Cannot mark delivered for order with status "${order.status}".`,
      });
    }

    order.status = "Delivered";
    order.amountCollected = amount;
    order.deliveredAt = new Date();
    await order.save();

    res.status(200).json({
      success: true,
      message: `Order ${order.orderNumber} marked as Delivered!`,
      order,
    });
  } catch (error) {
    next(error);
  }
};
