import { USER_ROLES, User } from "../models/User.js";
import { ApiError } from "../utils/apiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/response.js";
import { signToken } from "../utils/tokens.js";

const allowedSelfSignupRoles = ["customer", "designer", "merchant"];

const buildAuthResponse = (user) => ({
  user: user.toSafeObject(),
  token: signToken(user)
});

export const signup = asyncHandler(async (req, res) => {
  const { name, email, password, role = "customer", avatarUrl = "" } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, "Name, email, and password are required");
  }

  if (!USER_ROLES.includes(role) || !allowedSelfSignupRoles.includes(role)) {
    throw new ApiError(400, "Invalid signup role");
  }

  const user = await User.create({ name, email, password, role, avatarUrl });
  sendSuccess(res, 201, buildAuthResponse(user), "Signup successful");
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new ApiError(400, "Email and password are required");
  }

  const user = await User.findOne({ email }).select("+password");

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, "Invalid email or password");
  }

  sendSuccess(res, 200, buildAuthResponse(user), "Login successful");
});

export const getMe = asyncHandler(async (req, res) => {
  sendSuccess(res, 200, { user: req.user.toSafeObject() });
});
