import http from "node:http";
import { Server } from "socket.io";
import { createApp } from "./app.js";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";
import { registerChatSocket } from "./socket/chatSocket.js";
import { socketAuth } from "./socket/socketAuth.js";

const startServer = async () => {
  await connectDB();

  const app = createApp();
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: env.clientUrl,
      credentials: true
    }
  });

  io.use(socketAuth);
  registerChatSocket(io);
  app.set("io", io);

  server.listen(env.port, () => {
    console.log(`API running on http://localhost:${env.port}`);
  });
};

startServer();
