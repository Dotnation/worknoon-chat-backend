import express from "express";
import { listUsers, updateProfile } from "../controllers/userController.js";
import { authorize, protect } from "../middleware/auth.js";

export const userRoutes = express.Router();

userRoutes.use(protect);
userRoutes.get("/", authorize("admin", "agent"), listUsers);
userRoutes.patch("/me", updateProfile);
