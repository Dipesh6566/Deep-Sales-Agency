/**
 * Global error-handling middleware.
 * Registered LAST in app.js (after all routes).
 *
 * Notice Express recognizes an error middleware by its 4 parameters: (err, req, res, next).
 * Every error thrown in helpers or passed via next(err) ends up here and is returned
 * in the consistent format: { success: false, message: "..." }
 */
const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";

  // MongoDB duplicate key error (e.g., email already exists)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    statusCode = 409;
    message = `This ${field} is already registered.`;
  }

  // Mongoose validation error (e.g., phone must be 10 digits)
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((val) => val.message)
      .join(", ");
  }

  // Mongoose invalid ObjectId (e.g., /api/orders/not-a-valid-id)
  if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // Multer file size error
  if (err.code === "LIMIT_FILE_SIZE") {
    statusCode = 400;
    message = "Image size must be 5MB or smaller.";
  }

  res.status(statusCode).json({
    success: false,
    message,
    // Show stack trace only during local development for easier debugging
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};

export default errorHandler;
