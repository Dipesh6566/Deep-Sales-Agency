import User, { DELIVERY_REGIONS } from "../models/User.js";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import { getImageUrl } from "../middleware/uploadMiddleware.js";

/**
 * Helper: Loads the customer's cart populated with fresh product details & totals.
 */
const buildCartResponse = async (customerId) => {
  let cart = await Cart.findOne({ customer: customerId }).populate("items.product");
  if (!cart) {
    cart = await Cart.create({ customer: customerId, items: [] });
  }

  // Drop any deleted/deactivated products from the returned view
  const validItems = cart.items.filter((item) => item.product && item.product.isActive);
  let totalBoxes = 0;
  let totalAmount = 0;

  for (const item of validItems) {
    totalBoxes += item.boxes;
    totalAmount += item.boxes * item.product.cpb;
  }

  return {
    items: validItems,
    totalBoxes,
    totalAmount: Math.round(totalAmount * 100) / 100,
  };
};

/**
 * @route   PUT /api/customer/profile
 * @desc    Update Customer profile (everything except password)
 * @access  Customer only
 */
export const updateCustomerProfile = async (req, res, next) => {
  try {
    const customer = await User.findById(req.user._id);
    const { name, email, phone, shopName, shopAddress, region } = req.body;

    if (name !== undefined) customer.name = name.trim();
    if (email !== undefined) customer.email = email.toLowerCase().trim();
    if (phone !== undefined) customer.phone = phone.trim();
    if (shopName !== undefined) customer.shopName = shopName.trim();
    if (shopAddress !== undefined) customer.shopAddress = shopAddress.trim();
    if (region !== undefined) {
      if (!DELIVERY_REGIONS.includes(region)) {
        return res.status(400).json({
          success: false,
          message: `Region must be one of: ${DELIVERY_REGIONS.join(", ")}.`,
        });
      }
      customer.region = region;
    }
    if (req.file) customer.profilePhoto = getImageUrl(req.file);

    await customer.save();

    res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: customer,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/customer/cart
 * @desc    Get customer's MongoDB-backed cart with computed totals
 * @access  Customer only
 */
export const getCart = async (req, res, next) => {
  try {
    const cart = await buildCartResponse(req.user._id);
    res.status(200).json({ success: true, cart });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/customer/cart/item
 * @desc    Add product to cart OR set its exact box quantity (0 removes it)
 * @access  Customer only
 */
export const upsertCartItem = async (req, res, next) => {
  try {
    const { productId, boxes } = req.body;
    const qty = Number(boxes);

    if (!productId || Number.isNaN(qty) || qty < 0) {
      return res.status(400).json({
        success: false,
        message: "Valid productId and non-negative boxes quantity are required.",
      });
    }

    let cart = await Cart.findOne({ customer: req.user._id });
    if (!cart) {
      cart = await Cart.create({ customer: req.user._id, items: [] });
    }

    const existingIndex = cart.items.findIndex(
      (item) => item.product.toString() === productId
    );

    // Setting boxes to 0 removes the product from the cart
    if (qty === 0) {
      if (existingIndex > -1) cart.items.splice(existingIndex, 1);
      await cart.save();
      const updated = await buildCartResponse(req.user._id);
      return res.status(200).json({
        success: true,
        message: "Item removed from cart.",
        cart: updated,
      });
    }

    const product = await Product.findById(productId);
    if (!product || !product.isActive) {
      return res.status(404).json({
        success: false,
        message: "Product not found or currently unavailable.",
      });
    }

    // Customer cannot order more boxes than are currently in stock
    if (qty > product.stock) {
      return res.status(400).json({
        success: false,
        message: `Only ${product.stock} boxes of ${product.name} are in stock.`,
      });
    }

    if (existingIndex > -1) {
      cart.items[existingIndex].boxes = qty;
    } else {
      cart.items.push({ product: productId, boxes: qty });
    }

    await cart.save();
    const updated = await buildCartResponse(req.user._id);

    res.status(200).json({
      success: true,
      message: "Cart updated.",
      cart: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/customer/cart/item/:productId
 * @desc    Remove a single product from cart
 * @access  Customer only
 */
export const removeCartItem = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ customer: req.user._id });
    if (cart) {
      cart.items = cart.items.filter(
        (item) => item.product.toString() !== req.params.productId
      );
      await cart.save();
    }

    const updated = await buildCartResponse(req.user._id);
    res.status(200).json({
      success: true,
      message: "Item removed from cart.",
      cart: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/customer/cart
 * @desc    Empty the customer's cart
 * @access  Customer only
 */
export const clearCart = async (req, res, next) => {
  try {
    await Cart.findOneAndUpdate(
      { customer: req.user._id },
      { $set: { items: [] } },
      { upsert: true }
    );

    res.status(200).json({
      success: true,
      message: "Cart cleared.",
      cart: { items: [], totalBoxes: 0, totalAmount: 0 },
    });
  } catch (error) {
    next(error);
  }
};
