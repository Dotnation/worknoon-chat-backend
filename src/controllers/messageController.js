import { Conversation } from "../models/Conversation.js";
import { Message } from "../models/Message.js";
import { ApiError } from "../utils/apiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/response.js";

const userSelect = "name email role avatarUrl isOnline lastSeenAt";

const ensureConversationAccess = async (conversationId, userId) => {
  const conversation = await Conversation.findOne({
    _id: conversationId,
    "participants.user": userId
  });

  if (!conversation) {
    throw new ApiError(404, "Conversation not found");
  }

  return conversation;
};

export const listMessages = asyncHandler(async (req, res) => {
  await ensureConversationAccess(req.params.conversationId, req.user._id);

  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 30, 1), 100);
  const skip = (page - 1) * limit;

  const [messages, total] = await Promise.all([
    Message.find({
      conversation: req.params.conversationId,
      deletedAt: null
    })
      .populate("sender", userSelect)
      .populate("readBy.user", userSelect)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Message.countDocuments({
      conversation: req.params.conversationId,
      deletedAt: null
    })
  ]);

  sendSuccess(res, 200, {
    messages: messages.reverse(),
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

export const createMessage = asyncHandler(async (req, res) => {
  const { body = "", attachments = [] } = req.body;

  if (!body.trim() && attachments.length === 0) {
    throw new ApiError(400, "Message body or attachment is required");
  }

  const conversation = await ensureConversationAccess(req.params.conversationId, req.user._id);

  const message = await Message.create({
    conversation: conversation._id,
    sender: req.user._id,
    body,
    attachments,
    readBy: [{ user: req.user._id, readAt: new Date() }]
  });

  conversation.lastMessage = message._id;
  conversation.updatedAt = new Date();
  await conversation.save();

  await message.populate("sender", userSelect);

  const io = req.app.get("io");
  io.to(conversation._id.toString()).emit("message:new", {
    conversationId: conversation._id.toString(),
    message
  });

  sendSuccess(res, 201, { message }, "Message sent");
});

export const updateMessage = asyncHandler(async (req, res) => {
  const { body } = req.body;

  if (!body || !body.trim()) {
    throw new ApiError(400, "Message body is required");
  }

  const message = await Message.findById(req.params.messageId);

  if (!message || message.deletedAt) {
    throw new ApiError(404, "Message not found");
  }

  if (message.sender.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Only the sender can edit this message");
  }

  await ensureConversationAccess(message.conversation, req.user._id);

  message.body = body;
  message.editedAt = new Date();
  await message.save();
  await message.populate("sender", userSelect);

  req.app.get("io").to(message.conversation.toString()).emit("message:updated", { message });
  sendSuccess(res, 200, { message }, "Message updated");
});

export const deleteMessage = asyncHandler(async (req, res) => {
  const message = await Message.findById(req.params.messageId);

  if (!message || message.deletedAt) {
    throw new ApiError(404, "Message not found");
  }

  if (message.sender.toString() !== req.user._id.toString() && req.user.role !== "admin") {
    throw new ApiError(403, "Only the sender or admin can delete this message");
  }

  await ensureConversationAccess(message.conversation, req.user._id);

  message.deletedAt = new Date();
  await message.save();

  req.app.get("io").to(message.conversation.toString()).emit("message:deleted", {
    messageId: message._id,
    conversationId: message.conversation
  });

  sendSuccess(res, 200, null, "Message deleted");
});
