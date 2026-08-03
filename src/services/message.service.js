import mongoose from "mongoose";
import { Chat } from "../model/chat.model.js";
import { Message } from "../model/message.model.js";
import { assertParticipant } from "./chat.service.js";

export const sendMessage = async ({ chatId, senderId, text }) => {
  const chat = await assertParticipant(chatId, senderId);
  const receiverId = chat.participants.find((p) => p.toString() !== senderId.toString());

  const message = await Message.create({
    chat: chatId,
    sender: senderId,
    receiver: receiverId,
    text,
  });

  chat.lastMessage = message._id;
  chat.lastMessageAt = message.createdAt;
  const receiverKey = receiverId.toString();
  chat.unreadCount.set(receiverKey, (chat.unreadCount.get(receiverKey) ?? 0) + 1);
  await chat.save();

  return { message, receiverId };
};

export const markChatRead = async (chatId, userId) => {
  await Chat.updateOne({ _id: chatId }, { $set: { [`unreadCount.${userId}`]: 0 } });
};

export const listMessages = async (chatId, userId, { cursor, limit }) => {
  await assertParticipant(chatId, userId);

  const filter = { chat: chatId };
  if (cursor && mongoose.isValidObjectId(cursor)) {
    filter._id = { $lt: cursor };
  }

  const messages = await Message.find(filter).sort({ _id: -1 }).limit(limit + 1);
  const hasMore = messages.length > limit;
  const page = messages.slice(0, limit).reverse();

  await markChatRead(chatId, userId);

  return { messages: page, hasMore };
};

export const markDelivered = async (messageId) => {
  const message = await Message.findByIdAndUpdate(
    messageId,
    { status: "delivered" },
    { returnDocument: "after" },
  );
  return message;
};

/**
 * Marks every message in the chat addressed to userId that isn't already
 * "seen" as seen, in one batch. Idempotent - safe to call repeatedly (e.g.
 * on every incoming message while the chat is open).
 */
export const markSeen = async (chatId, userId) => {
  const chat = await assertParticipant(chatId, userId);

  const unseen = await Message.find({
    chat: chatId,
    receiver: userId,
    status: { $ne: "seen" },
  }).select("_id");

  if (unseen.length === 0) {
    return { messageIds: [], otherParticipantId: null };
  }

  const messageIds = unseen.map((m) => m._id);
  await Message.updateMany({ _id: { $in: messageIds } }, { status: "seen" });

  const otherParticipantId = chat.participants.find((p) => p.toString() !== userId.toString());

  return { messageIds, otherParticipantId };
};
