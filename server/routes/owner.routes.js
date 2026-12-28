import express from "express";
import {
  updateOwnerProfile,
  getWorkers,
  createWorker,
  updateWorker,
  toggleWorkerActive,
  getSuppliers,
  getSupplierDetails,
  getCustomers,
  getCustomerDetails,
} from "../controllers/ownerController.js";
import protect from "../middleware/authMiddleware.js";
import { authorizeRoles, requireCompleteProfile } from "../middleware/roleMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";

const router = express.Router();

// Every route below requires a logged-in Owner with a complete profile
router.use(protect, requireCompleteProfile, authorizeRoles("owner"));

router.put("/profile", upload.single("profilePhoto"), updateOwnerProfile);

router.get("/workers", getWorkers);
router.post("/workers", upload.single("profilePhoto"), createWorker);
router.put("/workers/:id", upload.single("profilePhoto"), updateWorker);
router.patch("/workers/:id/toggle-active", toggleWorkerActive);

router.get("/suppliers", getSuppliers);
router.get("/suppliers/:id", getSupplierDetails);

router.get("/customers", getCustomers);
router.get("/customers/:id", getCustomerDetails);

export default router;
