import { USER_ROLES, User } from "../models/User.js";
import { ApiError } from "../utils/apiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/response.js";

export const listUsers = asyncHandler(async (req, res) => {
  const filter = {};

  if (req.query.role) {
    if (!USER_ROLES.includes(req.query.role)) {
      throw new ApiError(400, "Invalid role filter");
    }
    filter.role = req.query.role;
  }

  const users = await User.find(filter).sort({ createdAt: -1 });
  sendSuccess(res, 200, { users });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ["name", "avatarUrl"];
  const updates = {};

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true
  });

  sendSuccess(res, 200, { user }, "Profile updated");
});
