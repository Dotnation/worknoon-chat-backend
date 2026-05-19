import mongoose from "mongoose";

const participantSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    role: {
      type: String,
      required: true
    },
    lastReadAt: {
      type: Date,
      default: null
    }
  },
  { _id: false }
);

const conversationSchema = new mongoose.Schema(
  {
    subject: {
      type: String,
      trim: true,
      maxlength: 160,
      default: "New conversation"
    },
    type: {
      type: String,
      enum: ["buyer_to_agent", "buyer_to_designer", "buyer_to_merchant", "general"],
      default: "general"
    },
    participants: {
      type: [participantSchema],
      validate: {
        validator: (participants) => participants.length >= 2,
        message: "A conversation requires at least two participants"
      }
    },
    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null
    },
    productContext: {
      productId: String,
      productName: String,
      orderId: String
    },
    archivedBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    ]
  },
  { timestamps: true }
);

conversationSchema.index({ "participants.user": 1, updatedAt: -1 });

export const Conversation = mongoose.model("Conversation", conversationSchema);
