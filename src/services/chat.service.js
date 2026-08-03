import { Chat } from "../model/chat.model.js";
import { ApiError } from "../utils/ApiError.js";
import { isInContacts } from "./contact.service.js";

export const createOrGetChat = async (requesterId, contactUserId) => {
  if (requesterId.toString() === contactUserId.toString()) {
    throw new ApiError(400, "You can't start a chat with yourself");
  }

  const allowed = await isInContacts(requesterId, contactUserId);
  if (!allowed) {
    throw new ApiError(403, "You can only chat with people in your contacts");
  }

  let chat = await Chat.findOne({
    participants: { $all: [requesterId, contactUserId], $size: 2 },
  });

  if (!chat) {
    chat = await Chat.create({ participants: [requesterId, contactUserId] });
  }

  return chat.populate("participants", "fullName profileImage isOnline lastSeen");
};

/**
 * Verifies chatId exists and userId is one of its participants. Shared by
 * chat.service and message.service so "am I allowed in this chat" is
 * enforced identically everywhere (REST and socket paths alike).
 */
export const assertParticipant = async (chatId, userId) => {
  const chat = await Chat.findById(chatId);
  if (!chat || !chat.participants.some((p) => p.toString() === userId.toString())) {
    throw new ApiError(404, "Chat not found");
  }
  return chat;
};

export const getChatById = async (chatId, userId) => {
  const chat = await assertParticipant(chatId, userId);
  await chat.populate(
    "participants",
    "fullName profileImage isOnline lastSeen bio status country state city phone",
  );
  const otherParticipant = chat.participants.find((p) => p._id.toString() !== userId.toString());
  return { _id: chat._id, otherParticipant };
};

export const listChats = async (userId, { page, limit }) => {
  const skip = (page - 1) * limit;

  const chats = await Chat.find({ participants: userId })
    .sort({ lastMessageAt: -1 })
    .skip(skip)
    .limit(limit + 1)
    .populate("participants", "fullName profileImage isOnline lastSeen")
    .populate("lastMessage", "text sender status createdAt");

  const hasMore = chats.length > limit;

  const results = chats.slice(0, limit).map((chat) => {
    const otherParticipant = chat.participants.find((p) => p._id.toString() !== userId.toString());
    return {
      _id: chat._id,
      otherParticipant,
      lastMessage: chat.lastMessage,
      lastMessageAt: chat.lastMessageAt,
      unreadCount: chat.unreadCount?.get(userId.toString()) ?? 0,
    };
  });

  return { chats: results, hasMore };
};
