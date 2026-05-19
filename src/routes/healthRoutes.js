import express from "express";
import { sendSuccess } from "../utils/response.js";

export const healthRoutes = express.Router();

healthRoutes.get("/", (_req, res) => {
  sendSuccess(res, 200, {
    service: "worknoon-chat-backend",
    status: "ok",
    timestamp: new Date().toISOString()
  });
});
