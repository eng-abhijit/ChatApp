import { Router } from "express";
import * as authController from "../controller/auth.controller.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  sendOtpValidator,
  resendOtpValidator,
  verifyOtpValidator,
  completeRegistrationValidator,
  loginValidator,
} from "../validators/auth.validator.js";
import { otpRequestLimiter, otpVerifyLimiter, loginLimiter } from "../middleware/rateLimiter.middleware.js";

const router = Router();

router.post("/register/send-otp", otpRequestLimiter, sendOtpValidator, validate, authController.sendRegistrationOtp);
router.post("/register/resend-otp", otpRequestLimiter, resendOtpValidator, validate, authController.resendRegistrationOtp);
router.post("/register/verify-otp", otpVerifyLimiter, verifyOtpValidator, validate, authController.verifyRegistrationOtp);
router.post("/register/complete", completeRegistrationValidator, validate, authController.completeRegistration);

router.post("/login", loginLimiter, loginValidator, validate, authController.login);
router.post("/refresh-token", authController.refreshToken);
router.post("/logout", authController.logout);

export default router;
