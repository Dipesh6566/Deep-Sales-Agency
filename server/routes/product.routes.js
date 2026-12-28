import express from "express";
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  toggleProductActive,
} from "../controllers/productController.js";
import protect from "../middleware/authMiddleware.js";
import { authorizeRoles, requireCompleteProfile } from "../middleware/roleMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.use(protect, requireCompleteProfile);

router.get("/", authorizeRoles("owner", "supplier", "customer"), getProducts);
router.get("/:id", authorizeRoles("owner", "supplier", "customer"), getProductById);

router.post("/", authorizeRoles("supplier"), upload.single("photo"), createProduct);
router.put("/:id", authorizeRoles("supplier", "owner"), upload.single("photo"), updateProduct);
router.patch("/:id/toggle-active", authorizeRoles("owner"), toggleProductActive);

export default router;
