import { assertParticipant } from "../../services/chat.service.js";

/**
 * Pure relay - no server-side typing state is kept. The receiving client is
 * responsible for auto-clearing its local "is typing" flag if a stop event
 * never arrives (e.g. the sender's tab crashes mid-keystroke).
 */
export const registerTypingHandlers = (io, socket) => {
  const relay = (event) => async ({ chatId }) => {
    try {
      const chat = await assertParticipant(chatId, socket.userId);
      const otherParticipantId = chat.participants.find(
        (p) => p.toString() !== socket.userId.toString(),
      );
      io.to(`user:${otherParticipantId}`).emit("typing:update", {
        chatId,
        userId: socket.userId,
        isTyping: event === "typing:start",
      });
    } catch {
      // Not a participant in this chat (or it doesn't exist) - drop silently.
    }
  };

  socket.on("typing:start", relay("typing:start"));
  socket.on("typing:stop", relay("typing:stop"));
};
