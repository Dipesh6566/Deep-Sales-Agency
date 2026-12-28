/**
 * Role-Based Access Control (RBAC) middleware.
 *
 * Usage in a route file:
 *   router.get("/workers", protect, requireCompleteProfile, authorizeRoles("owner"), getWorkers);
 */

/**
 * Blocks brand-new Google users who haven't finished the Complete Profile page yet.
 */
export const requireCompleteProfile = (req, res, next) => {
  if (!req.user?.isProfileComplete || req.user.role === "pending") {
    return res.status(403).json({
      success: false,
      message: "Please complete your profile before accessing this page.",
    });
  }
  next();
};

/**
 * Allows only users whose role is in `allowedRoles`.
 */
export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${allowedRoles.join(" or ")}.`,
      });
    }
    next();
  };
};
