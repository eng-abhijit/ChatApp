import * as messageService from "../../services/message.service.js";
import * as connectionManager from "../connectionManager.js";

export const registerMessageHandlers = (io, socket) => {
  socket.on("message:send", async ({ chatId, text, clientTempId }) => {
    if (typeof text !== "string" || !text.trim()) {
      return socket.emit("message:error", { clientTempId, message: "Message text is required" });
    }

    try {
      const { message, receiverId } = await messageService.sendMessage({
        chatId,
        senderId: socket.userId,
        text: text.trim(),
      });

      // Broadcast to every tab/device the sender has open, not just this socket.
      io.to(`user:${socket.userId}`).emit("message:ack", { clientTempId, message });

      const receiverKey = receiverId.toString();
      if (connectionManager.isOnline(receiverKey)) {
        const delivered = await messageService.markDelivered(message._id);
        io.to(`user:${receiverKey}`).emit("message:new", { message: delivered });
        io.to(`user:${socket.userId}`).emit("message:status", {
          messageIds: [message._id],
          status: "delivered",
        });
      } else {
        io.to(`user:${receiverKey}`).emit("message:new", { message });
      }
    } catch (err) {
      socket.emit("message:error", { clientTempId, message: err.message || "Could not send message" });
    }
  });

  socket.on("message:seen", async ({ chatId }) => {
    try {
      const { messageIds, otherParticipantId } = await messageService.markSeen(chatId, socket.userId);
      if (messageIds.length > 0) {
        io.to(`user:${otherParticipantId}`).emit("message:status", { messageIds, status: "seen" });
      }
    } catch {
      // Seen-marking is best-effort, not a critical path - silently ignore.
    }
  });
};
