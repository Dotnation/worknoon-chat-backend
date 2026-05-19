import { Conversation } from "../models/Conversation.js";
import { Message } from "../models/Message.js";
import { User } from "../models/User.js";
import { ApiError } from "../utils/apiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/response.js";

const userSelect = "name email role avatarUrl isOnline lastSeenAt";

const assertParticipant = (conversation, userId) => {
  const isParticipant = conversation.participants.some((participant) => {
    return participant.user.toString() === userId.toString();
  });

  if (!isParticipant) {
    throw new ApiError(403, "You are not a participant in this conversation");
  }
};

export const createConversation = asyncHandler(async (req, res) => {
  const { participantIds = [], subject, type = "general", productContext = {} } = req.body;
  const uniqueIds = [...new Set([req.user._id.toString(), ...participantIds])];

  if (uniqueIds.length < 2) {
    throw new ApiError(400, "At least one other participant is required");
  }

  const users = await User.find({ _id: { $in: uniqueIds } });

  if (users.length !== uniqueIds.length) {
    throw new ApiError(404, "One or more participants were not found");
  }

  const participants = users.map((user) => ({
    user: user._id,
    role: user.role,
    lastReadAt: user._id.equals(req.user._id) ? new Date() : null
  }));

  const conversation = await Conversation.create({
    subject,
    type,
    productContext,
    participants
  });

  await conversation.populate("participants.user", userSelect);
  sendSuccess(res, 201, { conversation }, "Conversation created");
});

export const listConversations = asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({
    "participants.user": req.user._id,
    archivedBy: { $ne: req.user._id }
  })
    .populate("participants.user", userSelect)
    .populate({
      path: "lastMessage",
      populate: { path: "sender", select: userSelect }
    })
    .sort({ updatedAt: -1 });

  sendSuccess(res, 200, { conversations });
});

export const getConversation = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.conversationId)
    .populate("participants.user", userSelect)
    .populate({
      path: "lastMessage",
      populate: { path: "sender", select: userSelect }
    });

  if (!conversation) {
    throw new ApiError(404, "Conversation not found");
  }

  assertParticipant(conversation, req.user._id);
  sendSuccess(res, 200, { conversation });
});

export const markConversationRead = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.conversationId);

  if (!conversation) {
    throw new ApiError(404, "Conversation not found");
  }

  assertParticipant(conversation, req.user._id);

  const now = new Date();
  conversation.participants = conversation.participants.map((participant) => {
    if (participant.user.toString() === req.user._id.toString()) {
      participant.lastReadAt = now;
    }
    return participant;
  });

  await conversation.save();

  await Message.updateMany(
    {
      conversation: conversation._id,
      "readBy.user": { $ne: req.user._id }
    },
    {
      $push: { readBy: { user: req.user._id, readAt: now } }
    }
  );

  sendSuccess(res, 200, { readAt: now }, "Conversation marked as read");
});

export const archiveConversation = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.conversationId);

  if (!conversation) {
    throw new ApiError(404, "Conversation not found");
  }

  assertParticipant(conversation, req.user._id);

  await Conversation.updateOne(
    { _id: conversation._id },
    { $addToSet: { archivedBy: req.user._id } }
  );

  sendSuccess(res, 200, null, "Conversation archived");
});
