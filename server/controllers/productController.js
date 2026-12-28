import Product from "../models/Product.js";
import { getImageUrl } from "../middleware/uploadMiddleware.js";

/**
 * @route   GET /api/products
 * @desc    Role-aware product listing with search, company filter & pagination
 *          - Owner: sees all products (active + inactive)
 *          - Supplier: sees only products they created
 *          - Customer: sees only active products
 * @access  Owner, Supplier, Customer
 */
export const getProducts = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 100);
    const skip = (page - 1) * limit;

    const filter = {};

    if (req.user.role === "supplier") {
      filter.supplier = req.user._id;
    } else if (req.user.role === "customer") {
      filter.isActive = true;
    }

    // Optional search by product name or company name
    if (req.query.search?.trim()) {
      const regex = new RegExp(req.query.search.trim(), "i");
      filter.$or = [{ name: regex }, { companyName: regex }];
    }

    // Optional exact company filter
    if (req.query.company?.trim()) {
      filter.companyName = new RegExp(`^${req.query.company.trim()}$`, "i");
    }

    const [products, total, companies] = await Promise.all([
      Product.find(filter)
        .populate("supplier", "name companyName phone email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Product.countDocuments(filter),
      // Return distinct company names so the Customer Products filter dropdown stays dynamic
      Product.distinct("companyName", req.user.role === "customer" ? { isActive: true } : {}),
    ]);

    res.status(200).json({
      success: true,
      products,
      companies: companies.sort(),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/products/:id
 * @desc    Get single product details
 * @access  Owner, Supplier (own product only), Customer (active only)
 */
export const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate(
      "supplier",
      "name companyName phone email companyDistrict"
    );

    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    // Ownership check for Suppliers
    if (
      req.user.role === "supplier" &&
      product.supplier._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only view your own products.",
      });
    }

    // Hide deactivated products from Customers
    if (req.user.role === "customer" && !product.isActive) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/products
 * @desc    Supplier creates a new product
 * @access  Supplier only
 */
export const createProduct = async (req, res, next) => {
  try {
    const { name, ppb, cpb, mrp } = req.body;

    if (!name?.trim() || !ppb || cpb === undefined || mrp === undefined) {
      return res.status(400).json({
        success: false,
        message: "Product name, PPB, CPB, and MRP are required.",
      });
    }

    const product = await Product.create({
      name: name.trim(),
      ppb: Number(ppb),
      cpb: Number(cpb),
      mrp: Number(mrp),
      // CPP is calculated automatically by Product.js pre("validate") hook
      supplier: req.user._id,
      companyName: req.user.companyName || "Unknown Company",
      photo: req.file ? getImageUrl(req.file) : "",
      stock: 0, // New products start at 0 until restocked & confirmed received
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: "Product created successfully.",
      product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/products/:id
 * @desc    Supplier edits their own product (or Owner edits any product)
 * @access  Supplier (own only), Owner
 */
export const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    if (
      req.user.role === "supplier" &&
      product.supplier.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only edit your own products.",
      });
    }

    const { name, ppb, cpb, mrp } = req.body;
    if (name !== undefined) product.name = name.trim();
    if (ppb !== undefined) product.ppb = Number(ppb);
    if (cpb !== undefined) product.cpb = Number(cpb);
    if (mrp !== undefined) product.mrp = Number(mrp);
    if (req.file) product.photo = getImageUrl(req.file);

    await product.save(); // Recomputes CPP automatically

    res.status(200).json({
      success: true,
      message: "Product updated successfully.",
      product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/products/:id/toggle-active
 * @desc    Owner activates or deactivates a product
 * @access  Owner only
 */
export const toggleProductActive = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    product.isActive = !product.isActive;
    await product.save();

    res.status(200).json({
      success: true,
      message: `Product ${product.isActive ? "activated" : "deactivated"} successfully.`,
      product,
    });
  } catch (error) {
    next(error);
  }
};
