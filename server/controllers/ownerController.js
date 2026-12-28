import User, { DELIVERY_REGIONS } from "../models/User.js";
import Product from "../models/Product.js";
import { getImageUrl } from "../middleware/uploadMiddleware.js";

/**
 * Helper: Safe pagination values from req.query (?page=1&limit=12).
 */
const getPagination = (query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 12, 1), 100);
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

/**
 * @route   PUT /api/owner/profile
 * @desc    Update Owner profile (everything except password)
 * @access  Owner only
 */
export const updateOwnerProfile = async (req, res, next) => {
  try {
    const owner = await User.findById(req.user._id);
    const { name, email, phone, ownerAddress } = req.body;

    if (name !== undefined) owner.name = name.trim();
    if (email !== undefined) owner.email = email.toLowerCase().trim();
    if (phone !== undefined) owner.phone = phone.trim();
    if (ownerAddress !== undefined) owner.ownerAddress = ownerAddress.trim();
    if (req.file) owner.profilePhoto = getImageUrl(req.file);

    await owner.save();

    res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: owner,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/owner/workers
 * @desc    List all workers (optional filter: ?activeOnly=true&region=East)
 *          When `region` is passed, workers in that region are sorted first.
 * @access  Owner only
 */
export const getWorkers = async (req, res, next) => {
  try {
    const filter = { role: "worker" };
    if (req.query.activeOnly === "true") {
      filter.isActive = true;
    }

    let workers = await User.find(filter).sort({ createdAt: -1 }).lean();

    // Prioritize matching region first (used in Order worker-assignment dropdown)
    if (req.query.region) {
      const targetRegion = req.query.region;
      workers = workers.sort((a, b) => {
        const aMatch = a.region === targetRegion ? 0 : 1;
        const bMatch = b.region === targetRegion ? 0 : 1;
        return aMatch - bMatch;
      });
    }

    res.status(200).json({
      success: true,
      count: workers.length,
      workers,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/owner/workers
 * @desc    Create a new Worker account (only Owner can create Workers)
 * @access  Owner only
 */
export const createWorker = async (req, res, next) => {
  try {
    const { name, email, phone, password, joinDate, bloodGroup, region } = req.body;

    if (!name?.trim() || !email?.trim() || !phone?.trim() || !password || !region) {
      return res.status(400).json({
        success: false,
        message: "Name, email, phone, temporary password, and region are required.",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Temporary password must be at least 6 characters.",
      });
    }

    if (!DELIVERY_REGIONS.includes(region)) {
      return res.status(400).json({
        success: false,
        message: `Region must be one of: ${DELIVERY_REGIONS.join(", ")}.`,
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const worker = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      password, // Automatically hashed by User.js pre("save")
      role: "worker",
      joinDate: joinDate ? new Date(joinDate) : new Date(),
      bloodGroup: bloodGroup?.trim() || "",
      region,
      profilePhoto: req.file ? getImageUrl(req.file) : "",
      authProvider: "local",
      isProfileComplete: true,
      isActive: true,
    });

    // Remove password hash before sending response
    const workerObj = worker.toObject();
    delete workerObj.password;

    res.status(201).json({
      success: true,
      message: "Worker created successfully.",
      worker: workerObj,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/owner/workers/:id
 * @desc    Edit a worker's details (except password)
 * @access  Owner only
 */
export const updateWorker = async (req, res, next) => {
  try {
    const worker = await User.findOne({ _id: req.params.id, role: "worker" });
    if (!worker) {
      return res.status(404).json({ success: false, message: "Worker not found." });
    }

    const { name, email, phone, joinDate, bloodGroup, region } = req.body;

    if (name !== undefined) worker.name = name.trim();
    if (email !== undefined) worker.email = email.toLowerCase().trim();
    if (phone !== undefined) worker.phone = phone.trim();
    if (joinDate !== undefined) worker.joinDate = new Date(joinDate);
    if (bloodGroup !== undefined) worker.bloodGroup = bloodGroup.trim();
    if (region !== undefined) {
      if (!DELIVERY_REGIONS.includes(region)) {
        return res.status(400).json({
          success: false,
          message: `Region must be one of: ${DELIVERY_REGIONS.join(", ")}.`,
        });
      }
      worker.region = region;
    }
    if (req.file) worker.profilePhoto = getImageUrl(req.file);

    await worker.save();

    res.status(200).json({
      success: true,
      message: "Worker updated successfully.",
      worker,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/owner/workers/:id/toggle-active
 * @desc    Activate or deactivate a worker
 * @access  Owner only
 */
export const toggleWorkerActive = async (req, res, next) => {
  try {
    const worker = await User.findOne({ _id: req.params.id, role: "worker" });
    if (!worker) {
      return res.status(404).json({ success: false, message: "Worker not found." });
    }

    worker.isActive = !worker.isActive;
    await worker.save();

    res.status(200).json({
      success: true,
      message: `Worker ${worker.isActive ? "activated" : "deactivated"} successfully.`,
      worker,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/owner/suppliers
 * @desc    Paginated list of all suppliers
 * @access  Owner only
 */
export const getSuppliers = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = { role: "supplier", isProfileComplete: true };

    const [suppliers, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      suppliers,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/owner/suppliers/:id
 * @desc    Single supplier details + list of products they supply
 * @access  Owner only
 */
export const getSupplierDetails = async (req, res, next) => {
  try {
    const supplier = await User.findOne({ _id: req.params.id, role: "supplier" });
    if (!supplier) {
      return res.status(404).json({ success: false, message: "Supplier not found." });
    }

    const products = await Product.find({ supplier: supplier._id }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      supplier,
      products,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/owner/customers
 * @desc    Paginated list of all customers
 * @access  Owner only
 */
export const getCustomers = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = { role: "customer", isProfileComplete: true };

    const [customers, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      customers,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/owner/customers/:id
 * @desc    Single customer details
 * @access  Owner only
 */
export const getCustomerDetails = async (req, res, next) => {
  try {
    const customer = await User.findOne({ _id: req.params.id, role: "customer" });
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found." });
    }

    res.status(200).json({
      success: true,
      customer,
    });
  } catch (error) {
    next(error);
  }
};
