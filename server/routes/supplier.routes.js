import express from "express";
import { updateSupplierProfile } from "../controllers/supplierController.js";
import protect from "../middleware/authMiddleware.js";
import { authorizeRoles, requireCompleteProfile } from "../middleware/roleMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.use(protect, requireCompleteProfile, authorizeRoles("supplier"));

router.put("/profile", upload.single("profilePhoto"), updateSupplierProfile);

export default router;
