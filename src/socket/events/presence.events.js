import { Chat } from "../../model/chat.model.js";

/**
 * Notifies only this user's chat partners (not their whole contact list) -
 * bounded by how many conversations they actually have.
 */
export const broadcastPresence = async (io, userId, isOnline, lastSeen) => {
  const chats = await Chat.find({ participants: userId }).select("participants");

  const partnerIds = new Set();
  for (const chat of chats) {
    for (const participant of chat.participants) {
      const id = participant.toString();
      if (id !== userId) partnerIds.add(id);
    }
  }

  for (const partnerId of partnerIds) {
    io.to(`user:${partnerId}`).emit("presence:update", { userId, isOnline, lastSeen });
  }
};
