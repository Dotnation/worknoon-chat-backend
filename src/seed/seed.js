import { connectDB } from "../config/db.js";
import { Conversation } from "../models/Conversation.js";
import { Message } from "../models/Message.js";
import { User } from "../models/User.js";

const users = [
  {
    name: "Admin User",
    email: "admin@worknoon.test",
    password: "Password123!",
    role: "admin"
  },
  {
    name: "Support Agent",
    email: "agent@worknoon.test",
    password: "Password123!",
    role: "agent"
  },
  {
    name: "Customer Buyer",
    email: "customer@worknoon.test",
    password: "Password123!",
    role: "customer"
  },
  {
    name: "Product Designer",
    email: "designer@worknoon.test",
    password: "Password123!",
    role: "designer"
  },
  {
    name: "Store Merchant",
    email: "merchant@worknoon.test",
    password: "Password123!",
    role: "merchant"
  }
];

const seed = async () => {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Conversation.deleteMany({}),
    Message.deleteMany({})
  ]);

  const createdUsers = await User.create(users);
  const byRole = Object.fromEntries(createdUsers.map((user) => [user.role, user]));

  const conversation = await Conversation.create({
    subject: "Order #WN-2048 delivery question",
    type: "buyer_to_agent",
    productContext: {
      productId: "sku-classic-chair-001",
      productName: "Classic Office Chair",
      orderId: "WN-2048"
    },
    participants: [
      {
        user: byRole.customer._id,
        role: byRole.customer.role,
        lastReadAt: new Date()
      },
      {
        user: byRole.agent._id,
        role: byRole.agent.role,
        lastReadAt: null
      }
    ]
  });

  const message = await Message.create({
    conversation: conversation._id,
    sender: byRole.customer._id,
    body: "Hi, can I confirm the delivery date for my chair order?",
    readBy: [{ user: byRole.customer._id, readAt: new Date() }]
  });

  conversation.lastMessage = message._id;
  await conversation.save();

  console.log("Seed completed.");
  console.table(
    createdUsers.map((user) => ({
      name: user.name,
      email: user.email,
      role: user.role,
      password: "Password123!"
    }))
  );

  process.exit(0);
};

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
