import express from "express";
import {
  archiveConversation,
  createConversation,
  getConversation,
  listConversations,
  markConversationRead
} from "../controllers/conversationController.js";
import {
  createMessage,
  deleteMessage,
  listMessages,
  updateMessage
} from "../controllers/messageController.js";
import { protect } from "../middleware/auth.js";
import { validateObjectId } from "../middleware/validateObjectId.js";

export const conversationRoutes = express.Router();

conversationRoutes.use(protect);

conversationRoutes
  .route("/")
  .get(listConversations)
  .post(createConversation);

conversationRoutes
  .route("/:conversationId")
  .get(validateObjectId("conversationId"), getConversation)
  .delete(validateObjectId("conversationId"), archiveConversation);

conversationRoutes.patch(
  "/:conversationId/read",
  validateObjectId("conversationId"),
  markConversationRead
);

conversationRoutes
  .route("/:conversationId/messages")
  .get(validateObjectId("conversationId"), listMessages)
  .post(validateObjectId("conversationId"), createMessage);

conversationRoutes
  .route("/:conversationId/messages/:messageId")
  .patch(validateObjectId("conversationId"), validateObjectId("messageId"), updateMessage)
  .delete(validateObjectId("conversationId"), validateObjectId("messageId"), deleteMessage);
