import { body } from "express-validator";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { PASSWORD_REGEX } from "../constants/auth.constants.js";

export const sendOtpValidator = [
  body("email").trim().notEmpty().withMessage("Email is required").isEmail().withMessage("Enter a valid email address").normalizeEmail(),
];

export const resendOtpValidator = sendOtpValidator;

export const verifyOtpValidator = [
  body("email").trim().notEmpty().isEmail().normalizeEmail(),
  body("otp").trim().notEmpty().withMessage("OTP is required").isLength({ min: 6, max: 6 }).withMessage("OTP must be 6 digits").isNumeric().withMessage("OTP must contain only digits"),
];

export const completeRegistrationValidator = [
  body("verificationToken").notEmpty().withMessage("Verification session is missing"),
  body("fullName").trim().notEmpty().withMessage("Full name is required").isLength({ min: 3, max: 50 }).withMessage("Full name must be 3-50 characters"),
  body("phone.countryCode").trim().notEmpty().withMessage("Country code is required").matches(/^\+\d{1,4}$/).withMessage("Country code must look like +91"),
  body("phone.number").trim().notEmpty().withMessage("Phone number is required").isNumeric().withMessage("Phone number must contain only digits"),
  body("phone").custom((phone) => {
    const parsed = parsePhoneNumberFromString(`${phone?.countryCode ?? ""}${phone?.number ?? ""}`);
    if (!parsed || !parsed.isValid()) {
      throw new Error("Enter a valid phone number for the selected country");
    }
    return true;
  }),
  body("password").notEmpty().withMessage("Password is required").matches(PASSWORD_REGEX).withMessage("Password must be 8+ characters and include uppercase, lowercase, a number, and a special character"),
  body("confirmPassword").notEmpty().withMessage("Please confirm your password").custom((value, { req }) => value === req.body.password).withMessage("Passwords do not match"),
];

export const loginValidator = [
  body("identifier").trim().notEmpty().withMessage("Email or phone number is required"),
  body("password").notEmpty().withMessage("Password is required"),
  body("rememberMe").optional().isBoolean().withMessage("rememberMe must be true or false").toBoolean(),
];
