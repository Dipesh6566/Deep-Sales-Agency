import express from "express";
import authRoutes from "./auth.routes.js";
import ownerRoutes from "./owner.routes.js";
import supplierRoutes from "./supplier.routes.js";
import workerRoutes from "./worker.routes.js";
import customerRoutes from "./customer.routes.js";
import productRoutes from "./product.routes.js";
import orderRoutes from "./order.routes.js";
import stockRoutes from "./stock.routes.js";

const router = express.Router();

// Health check route (great for testing if the server is alive)
router.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Deep Sales Agency API is running!",
  });
});

// Mount each domain's routes cleanly
router.use("/auth", authRoutes);
router.use("/owner", ownerRoutes);
router.use("/supplier", supplierRoutes);
router.use("/worker", workerRoutes);
router.use("/customer", customerRoutes);
router.use("/products", productRoutes);
router.use("/orders", orderRoutes);
router.use("/stock", stockRoutes);

export default router;
