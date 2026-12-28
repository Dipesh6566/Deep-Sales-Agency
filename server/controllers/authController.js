import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import User, { DELIVERY_REGIONS } from "../models/User.js";

// Helper client to verify Google ID tokens against our GOOGLE_CLIENT_ID
const getGoogleClient = () => new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

/**
 * Helper: Creates a signed JWT token containing the user's ID and role.
 */
const signToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
};

/**
 * Helper: Formats the user object safely (never includes password) for responses.
 */
const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  profilePhoto: user.profilePhoto,
  authProvider: user.authProvider,
  isProfileComplete: user.isProfileComplete,
  isActive: user.isActive,
  ownerAddress: user.ownerAddress,
  companyName: user.companyName,
  companyDistrict: user.companyDistrict,
  joinDate: user.joinDate,
  bloodGroup: user.bloodGroup,
  shopName: user.shopName,
  shopAddress: user.shopAddress,
  region: user.region,
  createdAt: user.createdAt,
});

/**
 * Helper: Validates role-specific required fields for Customer and Supplier.
 */
const validateRoleDetails = (role, body) => {
  if (role === "customer") {
    if (!body.shopName?.trim() || !body.shopAddress?.trim() || !body.region) {
      return "Shop name, shop address, and region are required for customers.";
    }
    if (!DELIVERY_REGIONS.includes(body.region)) {
      return `Region must be one of: ${DELIVERY_REGIONS.join(", ")}.`;
    }
  } else if (role === "supplier") {
    if (!body.companyName?.trim() || !body.companyDistrict?.trim()) {
      return "Company name and company district are required for suppliers.";
    }
  } else {
    return "Role must be either customer or supplier.";
  }
  return null;
};

/**
 * @route   POST /api/auth/register
 * @desc    Manual registration for Customer or Supplier only
 * @access  Public
 */
export const register = async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      password,
      confirmPassword,
      role,
      shopName,
      shopAddress,
      region,
      companyName,
      companyDistrict,
    } = req.body;

    if (!name?.trim() || !email?.trim() || !phone?.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email, phone number, and password are required.",
      });
    }

    if (!/^\d{10}$/.test(phone.trim())) {
      return res.status(400).json({
        success: false,
        message: "Phone number must be exactly 10 digits.",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long.",
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match with Confirm Passsword.",
      });
    }

    // Only Customer and Supplier can self-register (never Owner or Worker)
    const roleError = validateRoleDetails(role, req.body);
    if (roleError) {
      return res.status(400).json({ success: false, message: roleError });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      password, // Hashed automatically by User.js pre("save")
      role,
      authProvider: "local",
      isProfileComplete: true,
      isActive: true,
      ...(role === "customer" && {
        shopName: shopName.trim(),
        shopAddress: shopAddress.trim(),
        region,
      }),
      ...(role === "supplier" && {
        companyName: companyName.trim(),
        companyDistrict: companyDistrict.trim(),
      }),
    });

    const token = signToken(user);

    res.status(201).json({
      success: true,
      message: "Registration successful!",
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/login
 * @desc    Manual login with email & password (all 4 roles)
 * @access  Public
 */
export const login = async (req, res, next) => {
  try {
    const { email, password, asSupplier } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    // Explicitly select password since schema has select: false
    const user = await User.findOne({ email: normalizedEmail }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Deactivated Worker Guard
    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: "Your account has been deactivated. Contact the Owner.",
      });
    }

    // If the user signed up with Google and hasn't set a local password yet
    if (!user.password) {
      return res.status(400).json({
        success: false,
        message: "This account uses Google Sign-In. Please continue with Google.",
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Optional check for the "Supplier" checkbox on the login page
    if (asSupplier && user.role !== "supplier") {
      return res.status(403).json({
        success: false,
        message: "This email is not registered as a Supplier.",
      });
    }

    const token = signToken(user);

    res.status(200).json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/google
 * @desc    Google OAuth Login / Registration using Google ID Token
 * @access  Public
 *
 * HOW GOOGLE OAUTH WORKS HERE (from zero!):
 *  1. Frontend renders Google's button (`@react-oauth/google`).
 *  2. User clicks & picks their Google account -> Google gives React a signed ID Token (`credential`).
 *  3. React sends ONLY that `credential` string to THIS endpoint.
 *  4. Our backend asks `google-auth-library` to verify the signature & check it was meant for OUR app.
 *  5. If valid, Google's library gives us trusted user info: `email`, `name`, `picture`, `sub` (googleId).
 *  6. We check MongoDB:
 *     - Existing email -> log them in directly into their existing role (Owner/Worker/Supplier/Customer).
 *     - New email      -> create a "pending" account and send `isProfileComplete: false`
 *                         so React takes them to the Complete Profile page.
 */
export const googleAuth = async (req, res, next) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        success: false,
        message: "Google credential token is missing.",
      });
    }

    if (!process.env.GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID.includes("PASTE_YOUR")) {
      return res.status(500).json({
        success: false,
        message: "Google OAuth is not configured on the server yet.",
      });
    }

    // Verify the ID token cryptographically with Google
    const client = getGoogleClient();
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const { sub: googleId, email, name, picture } = payload;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Could not retrieve email from Google account.",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    let user = await User.findOne({ email: normalizedEmail });

    if (user) {
      // Existing user (Owner, Worker, Supplier, or Customer)
      if (user.isActive === false) {
        return res.status(403).json({
          success: false,
          message: "Your account has been deactivated. Contact the Owner.",
        });
      }

      // Link Google ID / photo if missing
      let changed = false;
      
      if (!user.googleId) {
        user.googleId = googleId;
        changed = true;
      }
      if (!user.profilePhoto && picture) {
        user.profilePhoto = picture;
        changed = true;
      }
      if (changed) await user.save();

      const token = signToken(user);
      return res.status(200).json({
        success: true,
        message: `Welcome back, ${user.name}!`,
        token,
        user: sanitizeUser(user),
      });
    }

    // New user -> create pending account; frontend forces Complete Profile page
    user = await User.create({
      name: name || normalizedEmail.split("@")[0],
      email: normalizedEmail,
      phone: "", // Will be collected on Complete Profile page
      role: "pending",
      profilePhoto: picture || "",
      authProvider: "google",
      googleId,
      isProfileComplete: false,
      isActive: true,
    });

    const token = signToken(user);
    return res.status(201).json({
      success: true,
      message: "Signed in with Google! Please complete your profile to continue.",
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Google authentication failed. Please try again.",
    });
  }
};

/**
 * @route   POST /api/auth/complete-profile
 * @desc    New Google users finish choosing Customer/Supplier + required details
 * @access  Private (must be logged in, only when isProfileComplete is false)
 */
export const completeProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (user.isProfileComplete && user.role !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Your profile is already complete.",
      });
    }

    const { role, phone, shopName, shopAddress, region, companyName, companyDistrict } = req.body;

    if (!phone?.trim() || !/^\d{10}$/.test(phone.trim())) {
      return res.status(400).json({
        success: false,
        message: "Phone number must be exactly 10 digits.",
      });
    }

    const roleError = validateRoleDetails(role, req.body);
    if (roleError) {
      return res.status(400).json({ success: false, message: roleError });
    }

    user.role = role;
    user.phone = phone.trim();
    user.isProfileComplete = true;

    if (role === "customer") {
      user.shopName = shopName.trim();
      user.shopAddress = shopAddress.trim();
      user.region = region;
    } else if (role === "supplier") {
      user.companyName = companyName.trim();
      user.companyDistrict = companyDistrict.trim();
    }

    await user.save();

    // Issue a fresh JWT containing the new role ("customer" or "supplier")
    const token = signToken(user);

    res.status(200).json({
      success: true,
      message: "Profile completed successfully!",
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/auth/me
 * @desc    Get currently logged-in user's profile
 * @access  Private
 */
export const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: sanitizeUser(req.user),
  });
};

/**
 * @route   PUT /api/auth/reset-password
 * @desc    Change password (or set first password for Google-only users)
 * @access  Private
 */
export const resetPassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 6 characters long.",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "New passwords do not match.",
      });
    }

    const user = await User.findById(req.user._id).select("+password");

    // If the user already has a password, require them to enter the current one
    if (user.password) {
      if (!currentPassword) {
        return res.status(400).json({
          success: false,
          message: "Please enter your current password.",
        });
      }
      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        return res.status(400).json({
          success: false,
          message: "Current password is incorrect.",
        });
      }
    }

    user.password = newPassword; // Automatically hashed by User.js pre("save")
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password updated successfully!",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/logout
 * @desc    Clears auth cookie if used
 * @access  Public
 */
export const logout = (_req, res) => {
  res.clearCookie("token");
  res.status(200).json({
    success: true,
    message: "Logged out successfully.",
  });
};
