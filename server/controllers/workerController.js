import User from "../models/User.js";
import { getImageUrl } from "../middleware/uploadMiddleware.js";

/**
 * @route   PUT /api/worker/profile
 * @desc    Update Worker profile.
 *          Workers CANNOT change password (use Reset Password),
 *          delivery region, joinDate, or active status (Owner-only).
 * @access  Worker only
 */
export const updateWorkerProfile = async (req, res, next) => {
  try {
    const worker = await User.findById(req.user._id);
    const { name, email, phone } = req.body;

    if (name !== undefined) worker.name = name.trim();
    if (email !== undefined) worker.email = email.toLowerCase().trim();
    if (phone !== undefined) worker.phone = phone.trim();
    if (req.file) worker.profilePhoto = getImageUrl(req.file);

    await worker.save();

    res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: worker,
    });
  } catch (error) {
    next(error);
  }
};
