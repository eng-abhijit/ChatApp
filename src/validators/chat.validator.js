import { body, param, query } from "express-validator";

export const createChatValidator = [
  body("contactUserId").isMongoId().withMessage("Invalid contact user id"),
];

export const chatIdParamValidator = [
  param("chatId").isMongoId().withMessage("Invalid chat id"),
];

export const listChatsValidator = [
  query("page").optional().isInt({ min: 1 }).withMessage("page must be a positive integer").toInt(),
  query("limit").optional().isInt({ min: 1, max: 50 }).withMessage("limit must be between 1 and 50").toInt(),
];

export const listMessagesValidator = [
  param("chatId").isMongoId().withMessage("Invalid chat id"),
  query("cursor").optional().isMongoId().withMessage("Invalid cursor"),
  query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("limit must be between 1 and 100").toInt(),
];
