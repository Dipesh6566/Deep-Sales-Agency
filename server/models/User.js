import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const REGIONS = ["North", "South", "East", "West"];
const ROLES = ["owner", "supplier", "worker", "customer"];

/**
 * Unified User collection for ALL 4 roles.
 * Why one collection?
 *  - Guarantees `email` is unique across the entire app (MongoDB unique index).
 *  - Makes login, Google OAuth, Reset Password, and RBAC checks simple and fast.
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      // Optional because Google OAuth users may not have a local password yet
      select: false, // Never return password in normal queries unless explicitly asked
    },
    phone: {
      type: String,
      trim: true,
      default: "",
      // Mongoose `min`/`max` only work on Numbers, not Strings!
      // Allow empty string only for new Google users before Complete Profile;
      // otherwise require exactly 10 numeric digits.
      validate: {
        validator: (value) => value === "" || /^\d{10}$/.test(value),
        message: "Phone number must be exactly 10 digits",
      },
    },
    role: {
      type: String,
      enum: [...ROLES, "pending"], // "pending" only until a new Google user completes profile
      default: "pending",
    },
    profilePhoto: {
      type: String,
      default: "",
    },

    // Authentication metadata
    authProvider: {
      type: String,
      enum: ["local", "google"],
      default: "local",
    },
    googleId: {
      type: String,
      default: null,
    },
    isProfileComplete: {
      type: Boolean,
      default: true, // Set to false for brand-new Google users until they pick role & details
    },

    // Used mainly for Workers (Owner can activate/deactivate)
    isActive: {
      type: Boolean,
      default: true,
    },

    // --- Role-specific fields ---

    // Owner
    ownerAddress: {
      type: String,
      trim: true,
      default: "",
    },

    // Supplier
    companyName: {
      type: String,
      trim: true,
      default: "",
    },
    companyDistrict: {
      type: String,
      trim: true,
      default: "",
    },

    // Worker
    joinDate: {
      type: Date,
      default: null,
    },
    bloodGroup: {
      type: String,
      trim: true,
      default: "",
    },

    // Customer
    shopName: {
      type: String,
      trim: true,
      default: "",
    },
    shopAddress: {
      type: String,
      trim: true,
      default: "",
    },

    // Shared by Worker (delivery region) and Customer (shop region)
    region: {
      type: String,
      enum: [...REGIONS, ""],
      default: "",
    },
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt
  },
);

/**
 * Automatically hash password before saving, ONLY if it exists and was modified.
 */
userSchema.pre("save", async function (next) {
  if (!this.password || !this.isModified("password")) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

/**
 * Helper method to compare a plain-text password against the hashed password.
 */
userSchema.methods.comparePassword = async function (enteredPassword) {
  if (!this.password) return false;
  return bcrypt.compare(enteredPassword, this.password);
};

export const USER_ROLES = ROLES;
export const DELIVERY_REGIONS = REGIONS;

const User = mongoose.model("User", userSchema);

export default User;
