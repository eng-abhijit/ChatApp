import multer from "multer";
import { ApiError } from "../utils/ApiError.js";

export const notFoundHandler = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  let error = err;

  if (err instanceof multer.MulterError) {
    error = new ApiError(400, err.message);
  } else if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    error = new ApiError(409, `This ${field} is already in use`);
  } else if (err?.name === "ValidationError") {
    error = new ApiError(400, err.message);
  } else if (!(err instanceof ApiError)) {
    error = new ApiError(
      500,
      err?.message || "Internal server error",
      [],
      err?.stack,
    );
  }

  if (process.env.NODE_ENV !== "production") {
    console.error(error);
  }

  return res.status(error.statusCode).json({
    success: false,
    statusCode: error.statusCode,
    message: error.message,
    errors: error.errors,
    data: null,
  });
};
