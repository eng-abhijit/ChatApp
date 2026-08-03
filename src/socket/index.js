import { Server } from "socket.io";
import { env } from "../config/env.js";
import { User } from "../model/user.model.js";
import { socketAuthMiddleware } from "./socket.auth.js";
import * as connectionManager from "./connectionManager.js";
import { registerMessageHandlers } from "./events/message.events.js";
import { registerTypingHandlers } from "./events/typing.events.js";
import { broadcastPresence } from "./events/presence.events.js";

export const initializeSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: { origin: env.corsOrigin, credentials: true },
  });

  io.use(socketAuthMiddleware);

  io.on("connection", async (socket) => {
    const userId = socket.userId;
    const wasOffline = !connectionManager.isOnline(userId);

    connectionManager.addConnection(userId, socket.id);
    socket.join(`user:${userId}`);

    // Register listeners synchronously, before any `await` below yields
    // control - otherwise a client that emits right after "connect" can
    // arrive before the listener exists and the event is silently dropped.
    registerMessageHandlers(io, socket);
    registerTypingHandlers(io, socket);

    socket.on("disconnect", async () => {
      const isLastConnection = connectionManager.removeConnection(userId, socket.id);
      if (isLastConnection) {
        const lastSeen = new Date();
        await User.findByIdAndUpdate(userId, { isOnline: false, lastSeen });
        await broadcastPresence(io, userId, false, lastSeen);
      }
    });

    if (wasOffline) {
      await User.findByIdAndUpdate(userId, { isOnline: true, lastSeen: null });
      await broadcastPresence(io, userId, true, null);
    }
  });

  return io;
};
