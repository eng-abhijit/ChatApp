import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import * as chatService from "../services/chat.service.js";
import * as messageService from "../services/message.service.js";

export const createChat = asyncHandler(async (req, res) => {
  const chat = await chatService.createOrGetChat(req.user._id, req.body.contactUserId);
  res.status(201).json(new ApiResponse(201, chat, "Chat ready"));
});

export const getChat = asyncHandler(async (req, res) => {
  const chat = await chatService.getChatById(req.params.chatId, req.user._id);
  res.status(200).json(new ApiResponse(200, chat, "Chat fetched"));
});

export const listChats = asyncHandler(async (req, res) => {
  const page = req.query.page || 1;
  const limit = req.query.limit || 20;
  const { chats, hasMore } = await chatService.listChats(req.user._id, { page, limit });
  res.status(200).json(new ApiResponse(200, { chats, page, limit, hasMore }, "Chats fetched"));
});

export const listMessages = asyncHandler(async (req, res) => {
  const limit = req.query.limit || 30;
  const { messages, hasMore } = await messageService.listMessages(req.params.chatId, req.user._id, {
    cursor: req.query.cursor,
    limit,
  });
  res.status(200).json(new ApiResponse(200, { messages, hasMore }, "Messages fetched"));
});
