import express from "express";
import {
  placeOrder,
  getOrders,
  getOrderById,
  acceptOrder,
  rejectOrder,
  assignWorker,
  startDelivery,
  markDelivered,
} from "../controllers/orderController.js";
import protect from "../middleware/authMiddleware.js";
import { authorizeRoles, requireCompleteProfile } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect, requireCompleteProfile);

// Customer places order from cart
router.post("/", authorizeRoles("customer"), placeOrder);

// List & details (role + ownership checked inside controller)
router.get("/", authorizeRoles("owner", "worker", "customer"), getOrders);
router.get("/:id", authorizeRoles("owner", "worker", "customer"), getOrderById);

// Owner actions
router.patch("/:id/accept", authorizeRoles("owner"), acceptOrder);
router.patch("/:id/reject", authorizeRoles("owner"), rejectOrder);
router.patch("/:id/assign-worker", authorizeRoles("owner"), assignWorker);

// Worker actions
router.patch("/:id/start-delivery", authorizeRoles("worker"), startDelivery);
router.patch("/:id/deliver", authorizeRoles("worker"), markDelivered);

export default router;
