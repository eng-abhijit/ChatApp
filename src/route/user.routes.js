import { Router } from "express";
import * as userController from "../controller/user.controller.js";
import { verifyJWT } from "../middleware/auth.middleware.js";
import { uploadProfileImages } from "../middleware/multer.middleware.js";
import { updateProfileValidator, userIdParamValidator, searchValidator } from "../validators/user.validator.js";
import { validate } from "../middleware/validate.middleware.js";
import { searchLimiter } from "../middleware/rateLimiter.middleware.js";

const router = Router();

router.use(verifyJWT);

router.get("/me", userController.getMe);
router.patch("/me", uploadProfileImages, updateProfileValidator, validate, userController.updateProfile);
router.delete("/me/profile-image", userController.removeProfileImage);
router.delete("/me/cover-image", userController.removeCoverImage);
router.get("/search", searchLimiter, searchValidator, validate, userController.searchUsers);
router.get("/:id", userIdParamValidator, validate, userController.getUserById);

export default router;
