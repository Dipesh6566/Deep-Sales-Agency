import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "path";
import apiRoutes from "./routes/index.js";
import errorHandler from "./middleware/errorMiddleware.js";

const app = express();

// Allow requests from our React frontend (Vite runs on http://localhost:5173)
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);

// Parse incoming JSON bodies and URL-encoded form data
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Serve locally uploaded images (e.g., http://localhost:5000/uploads/123.png)
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

// Mount all API routes under /api
app.use("/api", apiRoutes);

// 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Global error handler (MUST be registered last!)
app.use(errorHandler);

export default app;
