import mongoose from "mongoose";
import { ApiError } from "../utils/apiError.js";

export const validateObjectId = (paramName) => (req, _res, next) => {
  if (!mongoose.isValidObjectId(req.params[paramName])) {
    return next(new ApiError(400, `Invalid ${paramName}`));
  }

  next();
};
