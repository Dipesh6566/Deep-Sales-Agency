import jwt from "jsonwebtoken";
import User from "../models/User.js";

/**
 * Protects private routes by verifying the JWT token sent by the client.
 *
 * How the client sends it:
 *  - Authorization header: "Bearer <token>"
 *  - OR HTTP cookie named "token" (fallback)
 *
 * Also enforces the Deactivated Worker Guard:
 *  If the Owner deactivated a worker AFTER they logged in, this immediately
 *  blocks their very next API request.
 */
const protect = async (req, res, next) => {
  try {
    let token = null;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    } else if (req.cookies?.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Not authorized. Please log in first.",
      });
    }

    // Verify token signature & expiration using JWT_SECRET from .env
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch fresh user data from MongoDB (password is excluded by schema select: false)
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Account not found. Please log in again.",
      });
    }

    // Immediately block deactivated accounts (especially Workers)
    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: "Your account has been deactivated. Contact the Owner.",
      });
    }

    // Attach user to request so downstream middleware & controllers can read req.user
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired session. Please log in again.",
    });
  }
};

export default protect;
