import { Router } from "express";
import * as chatController from "../controller/chat.controller.js";
import { verifyJWT } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createChatValidator,
  chatIdParamValidator,
  listChatsValidator,
  listMessagesValidator,
} from "../validators/chat.validator.js";

const router = Router();

router.use(verifyJWT);

router.post("/", createChatValidator, validate, chatController.createChat);
router.get("/", listChatsValidator, validate, chatController.listChats);
router.get("/:chatId", chatIdParamValidator, validate, chatController.getChat);
router.get("/:chatId/messages", listMessagesValidator, validate, chatController.listMessages);

export default router;
