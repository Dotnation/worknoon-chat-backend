import { Conversation } from "../models/Conversation.js";
import { Message } from "../models/Message.js";
import { User } from "../models/User.js";

export const registerChatSocket = (io) => {
  io.on("connection", async (socket) => {
    const userId = socket.user._id.toString();

    await User.findByIdAndUpdate(userId, {
      isOnline: true,
      lastSeenAt: new Date()
    });

    socket.join(`user:${userId}`);
    socket.broadcast.emit("user:online", { userId });

    socket.on("conversation:join", async ({ conversationId }, callback) => {
      const conversation = await Conversation.findOne({
        _id: conversationId,
        "participants.user": userId
      });

      if (!conversation) {
        callback?.({ ok: false, message: "Conversation not found" });
        return;
      }

      socket.join(conversationId);
      callback?.({ ok: true, conversationId });
    });

    socket.on("conversation:leave", ({ conversationId }) => {
      socket.leave(conversationId);
    });

    socket.on("typing:start", ({ conversationId }) => {
      socket.to(conversationId).emit("typing:start", {
        conversationId,
        user: {
          id: userId,
          name: socket.user.name,
          role: socket.user.role
        }
      });
    });

    socket.on("typing:stop", ({ conversationId }) => {
      socket.to(conversationId).emit("typing:stop", {
        conversationId,
        userId
      });
    });

    socket.on("message:read", async ({ conversationId, messageId }, callback) => {
      const conversation = await Conversation.findOne({
        _id: conversationId,
        "participants.user": userId
      });

      if (!conversation) {
        callback?.({ ok: false, message: "Conversation not found" });
        return;
      }

      const readAt = new Date();

      await Message.updateOne(
        {
          _id: messageId,
          conversation: conversationId,
          "readBy.user": { $ne: userId }
        },
        {
          $push: { readBy: { user: userId, readAt } }
        }
      );

      socket.to(conversationId).emit("message:read", {
        conversationId,
        messageId,
        userId,
        readAt
      });

      callback?.({ ok: true, readAt });
    });

    socket.on("disconnect", async () => {
      await User.findByIdAndUpdate(userId, {
        isOnline: false,
        lastSeenAt: new Date()
      });

      socket.broadcast.emit("user:offline", {
        userId,
        lastSeenAt: new Date()
      });
    });
  });
};
