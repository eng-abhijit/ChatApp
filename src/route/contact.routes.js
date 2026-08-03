import { Router } from "express";
import * as contactController from "../controller/contact.controller.js";
import { verifyJWT } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { contactMutationLimiter } from "../middleware/rateLimiter.middleware.js";
import {
  addContactValidator,
  bulkAddContactsValidator,
  contactIdParamValidator,
  listContactsValidator,
} from "../validators/contact.validator.js";

const router = Router();

router.use(verifyJWT);

router.get("/", listContactsValidator, validate, contactController.listContacts);
router.post("/", contactMutationLimiter, addContactValidator, validate, contactController.addContact);
router.post("/bulk", contactMutationLimiter, bulkAddContactsValidator, validate, contactController.addContactsBulk);
router.delete("/:id", contactIdParamValidator, validate, contactController.removeContact);

export default router;
