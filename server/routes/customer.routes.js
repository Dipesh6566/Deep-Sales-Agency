import express from "express";
import {
  updateCustomerProfile,
  getCart,
  upsertCartItem,
  removeCartItem,
  clearCart,
} from "../controllers/customerController.js";
import protect from "../middleware/authMiddleware.js";
import { authorizeRoles, requireCompleteProfile } from "../middleware/roleMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.use(protect, requireCompleteProfile, authorizeRoles("customer"));

router.put("/profile", upload.single("profilePhoto"), updateCustomerProfile);

router.get("/cart", getCart);
router.put("/cart/item", upsertCartItem);
router.delete("/cart/item/:productId", removeCartItem);
router.delete("/cart", clearCart);

export default router;
