import express from "express";
import { updateWorkerProfile } from "../controllers/workerController.js";
import protect from "../middleware/authMiddleware.js";
import { authorizeRoles, requireCompleteProfile } from "../middleware/roleMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.use(protect, requireCompleteProfile, authorizeRoles("worker"));

router.put("/profile", upload.single("profilePhoto"), updateWorkerProfile);

export default router;
