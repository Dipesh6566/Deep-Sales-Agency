import express from "express";
import {
  createRestockOrder,
  getRestockOrders,
  getRestockOrderById,
  updateRestockStatus,
  confirmRestockReceived,
  getStockLedger,
  manualAdjustStock,
} from "../controllers/stockController.js";
import protect from "../middleware/authMiddleware.js";
import { authorizeRoles, requireCompleteProfile } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect, requireCompleteProfile);

// Restock orders
router.post("/restock-orders", authorizeRoles("owner"), createRestockOrder);
router.get("/restock-orders", authorizeRoles("owner", "supplier"), getRestockOrders);
router.get("/restock-orders/:id", authorizeRoles("owner", "supplier"), getRestockOrderById);
router.patch("/restock-orders/:id/status", authorizeRoles("supplier"), updateRestockStatus);
router.post(
  "/restock-orders/:id/confirm-received",
  authorizeRoles("owner"),
  confirmRestockReceived
);

// Stock history ledger (append-only — no PUT or DELETE routes!)
router.get("/ledger", authorizeRoles("owner"), getStockLedger);
router.post("/adjust", authorizeRoles("owner"), manualAdjustStock);

export default router;
