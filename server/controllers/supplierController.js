import User from "../models/User.js";
import Product from "../models/Product.js";
import { getImageUrl } from "../middleware/uploadMiddleware.js";

/**
 * @route   PUT /api/supplier/profile
 * @desc    Update Supplier profile (everything except password)
 * @access  Supplier only
 */
export const updateSupplierProfile = async (req, res, next) => {
  try {
    const supplier = await User.findById(req.user._id);
    const { name, email, phone, companyName, companyDistrict } = req.body;
    const oldCompanyName = supplier.companyName;

    if (name !== undefined) supplier.name = name.trim();
    if (email !== undefined) supplier.email = email.toLowerCase().trim();
    if (phone !== undefined) supplier.phone = phone.trim();
    if (companyName !== undefined) supplier.companyName = companyName.trim();
    if (companyDistrict !== undefined) supplier.companyDistrict = companyDistrict.trim();
    if (req.file) supplier.profilePhoto = getImageUrl(req.file);

    await supplier.save();

    // Keep companyName in sync across this supplier's products (past orders remain snapshotted)
    if (companyName !== undefined && supplier.companyName !== oldCompanyName) {
      await Product.updateMany(
        { supplier: supplier._id },
        { $set: { companyName: supplier.companyName } }
      );
    }

    res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: supplier,
    });
  } catch (error) {
    next(error);
  }
};
