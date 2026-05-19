import { env } from "../config/env.js";
import { ApiError } from "../utils/apiError.js";

export const notFound = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

export const errorHandler = (error, _req, res, _next) => {
  const statusCode = error.statusCode || 500;

  if (error.name === "ValidationError") {
    return res.status(422).json({
      success: false,
      message: "Validation failed",
      details: Object.values(error.errors).map((item) => item.message)
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "A record with this value already exists",
      details: error.keyValue
    });
  }

  return res.status(statusCode).json({
    success: false,
    message: error.message || "Internal server error",
    stack: env.nodeEnv === "production" ? undefined : error.stack
  });
};
